import cv2
import time
import threading
from typing import List, Optional, Dict, Any, Generator
from core.threaded_capture import ThreadedCamera
from core.ppe_detector import ppe_detector
from core.tracker import WorkerTrackerManager
from core.rule_engine import rule_engine
from core.employee_registry import biometric_registry
from utils.visualizer import visualizer
from services.supabase_uploader import supabase_uploader
from services.backend_client import backend_client
from utils.logger import logger
from config import settings

class CameraStreamProcessor:
    """
    Dedicated worker thread for capturing frames from an RTSP camera / webcam / video feed,
    running YOLO PPE detection + ByteTrack tracking, and dispatching violation events.
    Also caches the latest annotated JPEG frame for live browser MJPEG streaming.
    """

    def __init__(
        self,
        session_id: str,
        camera_id: str,
        rtsp_url: str,
        zone_id: Optional[str] = None,
        required_ppe: Optional[List[str]] = None,
        frame_interval_seconds: float = 0.15
    ):
        self.session_id = session_id
        self.camera_id = camera_id
        self.rtsp_url = rtsp_url
        self.zone_id = zone_id
        # Default to standard safety gear if zone has no specific PPE rules configured
        clean_ppe = [r.strip() for r in (required_ppe or []) if r and r.strip()]
        self.required_ppe = clean_ppe if clean_ppe else ["Hardhat", "Safety Vest"]
        self.frame_interval_seconds = max(0.05, frame_interval_seconds)

        self.running = False
        self.thread: Optional[threading.Thread] = None
        self.tracker_manager = WorkerTrackerManager()
        self.last_frame_time = 0.0
        self.total_frames_processed = 0
        self.total_violations_flagged = 0

        # Live MJPEG Streaming Cache
        self.latest_annotated_jpeg: Optional[bytes] = None
        self.frame_lock = threading.Lock()
        self.camera: Optional[ThreadedCamera] = None

    def start(self):
        """Starts background worker thread."""
        if self.running:
            logger.warning(f"Stream session {self.session_id} is already running.")
            return

        self.running = True
        self.camera = ThreadedCamera(self.rtsp_url)
        self.thread = threading.Thread(target=self._run_capture_loop, daemon=True)
        self.thread.start()
        logger.info(f"Started monitoring stream for session: {self.session_id} (Camera: {self.camera_id})")

    def stop(self):
        """Signals worker thread to gracefully stop."""
        logger.info(f"Stopping monitoring stream for session: {self.session_id}")
        self.running = False
        if self.camera:
            self.camera.release()
        if self.thread and self.thread.is_alive():
            self.thread.join(timeout=2.0)
        logger.info(f"Stream session {self.session_id} stopped.")

    def _run_capture_loop(self):
        reconnect_delay = 2.0
        cached_evaluations: List[Dict[str, Any]] = []

        while self.running:
            if not self.camera or not self.camera.is_opened():
                logger.warning(f"Re-initializing camera for session {self.session_id}...")
                if self.camera:
                    self.camera.release()
                self.camera = ThreadedCamera(self.rtsp_url)
                time.sleep(reconnect_delay)
                continue

            ret, frame = self.camera.read()
            if not ret or frame is None:
                time.sleep(0.02)
                continue

            now = time.time()
            # Process AI inference at tuned cadence, updating cached bounding boxes
            if (now - self.last_frame_time) >= self.frame_interval_seconds:
                self.last_frame_time = now
                self.total_frames_processed += 1

                try:
                    cached_evaluations = self._process_single_frame(frame)
                except Exception as e:
                    logger.error(f"Error processing frame in session {self.session_id}: {e}")

                # Clean up old tracks periodically
                if self.total_frames_processed % 30 == 0:
                    self.tracker_manager.cleanup_stale_tracks()

            # Continuously render live MJPEG frame at full camera FPS
            annotated_frame = visualizer.annotate_frame(frame, cached_evaluations, zone_id=self.zone_id)
            jpeg_bytes = visualizer.encode_to_jpeg(annotated_frame, quality=60)

            with self.frame_lock:
                self.latest_annotated_jpeg = jpeg_bytes

            time.sleep(0.01)

    def _process_single_frame(self, frame: cv2.Mat):
        # 1. Detect Persons & Associate Gear with native 640px inference
        detected_persons = ppe_detector.detect_and_associate(
            frame,
            confidence_threshold=0.28,
            track=False
        )

        evaluated_list = []
        claimed_track_ids = set()

        if detected_persons:
            for idx, p in enumerate(detected_persons):
                worker_state = self.tracker_manager.get_or_create(
                    p.get("track_id"),
                    box=p["box"],
                    claimed_ids=claimed_track_ids
                )
                claimed_track_ids.add(worker_state.track_id)
                
                # Throttled biometric identity check on live head crop
                if worker_state.can_attempt_face_check() and p.get("head_crop") is not None:
                    try:
                        match = biometric_registry.identify_crop(p["head_crop"])
                        if match:
                            worker_state.set_identity(
                                employee_id=match["employee_id"],
                                employee_name=match["name"],
                                confidence=match["similarity"]
                            )
                            logger.info(f"👤 Identified Track #{worker_state.track_id} as: {match['name']} ({match['similarity']:.2f})")
                    except Exception as bio_err:
                        logger.debug(f"Biometric identification skipped for track #{worker_state.track_id}: {bio_err}")

                # Smooth gear observations over recent rolling frames
                worker_state.add_gear_observation(p["detected_ppe"])
                smoothed_gear = worker_state.get_smoothed_gear()

                # Evaluate Zone Compliance Rules
                eval_result = rule_engine.evaluate_compliance(
                    worker_track=worker_state,
                    detected_gear=smoothed_gear,
                    required_ppe=self.required_ppe,
                    cooldown_seconds=settings.VIOLATION_COOLDOWN_SECONDS
                )

                p_annotated = {
                    **p,
                    "track_id": worker_state.track_id,
                    "is_compliant": eval_result["is_compliant"],
                    "missing_ppe": eval_result["missing_ppe"],
                    "employee_id": worker_state.employee_id,
                    "employee_name": worker_state.employee_name or (f"Worker #{worker_state.track_id}" if worker_state.track_id > 0 else "Worker"),
                    "should_dispatch_alert": eval_result.get("should_dispatch_alert", False),
                    "eval_result": eval_result
                }
                evaluated_list.append(p_annotated)

            # Dispatch violations for each flagged worker independently in background threads
            for p_item in evaluated_list:
                if p_item.get("should_dispatch_alert"):
                    self.total_violations_flagged += 1
                    threading.Thread(
                        target=self._dispatch_violation,
                        args=(frame.copy(), p_item, p_item["eval_result"], list(evaluated_list)),
                        daemon=True
                    ).start()

        return evaluated_list

    def _dispatch_violation(
        self,
        frame: cv2.Mat,
        person_data: Dict[str, Any],
        eval_result: Dict[str, Any],
        all_persons: Optional[List[Dict[str, Any]]] = None
    ):
        """Renders evidence snapshot, uploads to Supabase, and calls backend API."""
        try:
            # Prevent uploading blank / pitch-black sensor initialization frames
            if frame is None or float(frame.mean()) < 6.0:
                logger.warning("Frame sensor is dark/blank; skipping snapshot dispatch.")
                return

            # Snapshot shows full scene with all workers annotated
            persons_to_draw = all_persons if all_persons else [person_data]
            annotated_frame = visualizer.annotate_frame(frame, persons_to_draw, zone_id=self.zone_id)
            jpeg_bytes = visualizer.encode_to_jpeg(annotated_frame, quality=85)

            prefix_name = f"violation-{person_data.get('employee_name', 'worker').replace(' ', '_').lower()}"
            snapshot_url = supabase_uploader.upload_violation_snapshot(
                image_bytes=jpeg_bytes,
                session_id=self.session_id,
                prefix=prefix_name
            )

            backend_client.report_detection_event(
                session_id=self.session_id,
                employee_id=person_data.get("employee_id"),
                detected_ppe_items=person_data.get("detected_ppe", []),
                missing_ppe_items=eval_result.get("missing_ppe", []),
                snapshot_url=snapshot_url,
                confidence=person_data.get("confidence", 0.90)
            )
        except Exception as err:
            logger.error(f"Failed to dispatch violation evidence: {err}")

    def iter_mjpeg_frames(self) -> Generator[bytes, None, None]:
        """Yields continuous multipart JPEG frame stream for HTML <img> streaming."""
        while self.running:
            with self.frame_lock:
                frame_bytes = self.latest_annotated_jpeg

            if frame_bytes:
                yield (
                    b'--frame\r\n'
                    b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n'
                )
            time.sleep(0.04)  # ~25 FPS output stream
