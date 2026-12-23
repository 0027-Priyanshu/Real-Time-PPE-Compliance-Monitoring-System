import cv2
import time
import numpy as np
from fastapi import APIRouter, HTTPException, Header, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any, Generator
from services.stream_manager import stream_manager
from core.ppe_detector import ppe_detector
from core.rule_engine import rule_engine
from core.tracker import WorkerTrackerManager
from core.employee_registry import biometric_registry
from services.supabase_uploader import supabase_uploader
from services.backend_client import backend_client
from utils.visualizer import visualizer
from utils.logger import logger
from config import settings

router = APIRouter(prefix="/api/v1/stream", tags=["Live Camera Stream Monitoring"])

class StreamStartRequest(BaseModel):
    session_id: str = Field(..., description="Unique monitoring session UUID from backend")
    camera_id: str = Field(..., description="Camera UUID or hardware identifier")
    rtsp_url: str = Field(..., description="RTSP URL, webcam index ('0'), or video path")
    zone_id: Optional[str] = Field(None, description="Monitored zone UUID")
    required_ppe: Optional[List[str]] = Field(default_factory=list, description="Mandatory PPE checklist for this zone")
    frame_interval_seconds: Optional[float] = Field(0.5, description="Inference frequency (seconds per frame)")

class StreamStartResponse(BaseModel):
    success: bool
    message: str
    session_id: str

class StreamStopRequest(BaseModel):
    session_id: str = Field(..., description="Session UUID to stop")

class StreamStopResponse(BaseModel):
    success: bool
    message: str

@router.post("/start", response_model=StreamStartResponse)
async def start_stream(
    payload: StreamStartRequest,
    x_api_key: Optional[str] = Header(None, alias="X-API-Key")
):
    """
    Initializes a background AI detection thread for an RTSP camera or webcam.
    Called by backend when an admin starts a Monitoring Session.
    """
    if settings.AI_SERVICE_API_KEY and x_api_key != settings.AI_SERVICE_API_KEY:
        raise HTTPException(status_code=401, detail="Invalid or missing X-API-Key")

    logger.info(
        f"Starting monitoring stream for camera {payload.camera_id} "
        f"(Session: {payload.session_id}, Zone: {payload.zone_id})"
    )

    try:
        stream_manager.start_stream(
            session_id=payload.session_id,
            camera_id=payload.camera_id,
            rtsp_url=payload.rtsp_url,
            zone_id=payload.zone_id,
            required_ppe=payload.required_ppe,
            frame_interval_seconds=payload.frame_interval_seconds or 0.5
        )
        return StreamStartResponse(
            success=True,
            message=f"Stream monitoring successfully initialized for camera {payload.camera_id}",
            session_id=payload.session_id
        )
    except Exception as e:
        logger.error(f"Failed to start stream processor: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to start camera stream: {str(e)}")

@router.post("/stop", response_model=StreamStopResponse)
async def stop_stream(
    payload: StreamStopRequest,
    x_api_key: Optional[str] = Header(None, alias="X-API-Key")
):
    """
    Terminates the background AI capture loop for a given monitoring session.
    """
    if settings.AI_SERVICE_API_KEY and x_api_key != settings.AI_SERVICE_API_KEY:
        raise HTTPException(status_code=401, detail="Invalid or missing X-API-Key")

    logger.info(f"Received stop signal for session: {payload.session_id}")
    stopped = stream_manager.stop_stream(payload.session_id)

    if not stopped:
        return StreamStopResponse(
            success=False,
            message=f"No running stream found for session {payload.session_id}"
        )

    return StreamStopResponse(
        success=True,
        message="Stream capture thread gracefully terminated"
    )

@router.get("/active")
async def list_active_streams():
    """Returns the list of all currently running camera streams and frame statistics."""
    return {
        "active_streams_count": len(stream_manager.active_processors),
        "streams": stream_manager.get_active_streams()
    }

@router.get("/live/{session_id}")
@router.get("/{session_id}/live")
async def get_live_mjpeg_stream(session_id: str):
    """
    Streams live AI-annotated video frames (with green/red bounding boxes, names, and tags)
    in standard MJPEG format for direct HTML <img> embedding in React/Vue/Web frontends.
    """
    generator = stream_manager.get_stream_generator(session_id)
    if not generator:
        raise HTTPException(
            status_code=404,
            detail=f"Monitoring session '{session_id}' is not active or has been stopped."
        )

    return StreamingResponse(
        generator,
        media_type="multipart/x-mixed-replace; boundary=frame"
    )

from core.threaded_capture import ThreadedCamera

def _generate_preview_mjpeg(source_str: str, required_ppe: List[str]) -> Generator[bytes, None, None]:
    # Ensure biometric database is synced with backend on stream connection
    try:
        biometric_registry.sync_from_backend()
    except Exception:
        pass

    camera = ThreadedCamera(source_str)
    if not camera.is_opened():
        logger.warning(f"Preview camera failed to open for source: {source_str}. Yielding placeholder...")
        h, w = 480, 640
        err_img = np.zeros((h, w, 3), dtype=np.uint8)
        err_img[:] = (24, 28, 38)
        cv2.putText(err_img, "Camera Feed Not Available", (120, 220), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (80, 80, 240), 2)
        cv2.putText(err_img, f"Source: {source_str}", (120, 260), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (180, 180, 180), 1)
        cv2.putText(err_img, "Please select 'Webcam (Device 0)' in Camera settings", (120, 290), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (140, 140, 140), 1)
        jpeg_bytes = visualizer.encode_to_jpeg(err_img, quality=70)
        while True:
            yield (
                b'--frame\r\n'
                b'Content-Type: image/jpeg\r\n\r\n' + jpeg_bytes + b'\r\n'
            )
            time.sleep(1.0)

    tracker_manager = WorkerTrackerManager()
    frame_count = 0
    cached_evaluated_list = []
    
    try:
        while camera.is_opened():
            ret, frame = camera.read()
            if not ret or frame is None:
                time.sleep(0.01)
                continue

            frame_count += 1

            # Run AI inference on every 2nd frame for maximum FPS and responsiveness
            if frame_count % 2 == 1 or not cached_evaluated_list:
                detected_persons = ppe_detector.detect_and_associate(frame, confidence_threshold=0.28, track=False)
                evaluated_list = []
                claimed_track_ids = set()

                for idx, p in enumerate(detected_persons):
                    worker_state = tracker_manager.get_or_create(
                        p.get("track_id"),
                        box=p["box"],
                        claimed_ids=claimed_track_ids
                    )
                    claimed_track_ids.add(worker_state.track_id)
                    
                    # Throttled biometric check on this person's head crop
                    if worker_state.can_attempt_face_check() and p.get("head_crop") is not None:
                        try:
                            match = biometric_registry.identify_crop(p["head_crop"])
                            if match:
                                worker_state.set_identity(
                                    employee_id=match["employee_id"],
                                    employee_name=match["name"],
                                    confidence=match["similarity"]
                                )
                        except Exception as bio_err:
                            logger.debug(f"Biometric identification skipped in preview: {bio_err}")

                    worker_state.add_gear_observation(p["detected_ppe"])
                    smoothed = worker_state.get_smoothed_gear()

                    eval_res = rule_engine.evaluate_compliance(
                        worker_track=worker_state,
                        detected_gear=smoothed,
                        required_ppe=required_ppe,
                        cooldown_seconds=15.0
                    )

                    p_annotated = {
                        **p,
                        "track_id": worker_state.track_id,
                        "is_compliant": eval_res["is_compliant"],
                        "missing_ppe": eval_res["missing_ppe"],
                        "employee_id": worker_state.employee_id,
                        "employee_name": worker_state.employee_name or (f"Worker #{worker_state.track_id}" if worker_state.track_id > 0 else "Worker"),
                        "should_dispatch_alert": eval_res.get("should_dispatch_alert", False),
                        "eval_res": eval_res,
                        "worker_state": worker_state
                    }
                    evaluated_list.append(p_annotated)

                # Process violation snapshots for each violating employee in the frame independently
                for p_item in evaluated_list:
                    if p_item.get("should_dispatch_alert"):
                        try:
                            if frame is not None and float(frame.mean()) >= 6.0:
                                # Snapshot shows full context with all people in frame annotated
                                violation_frame = visualizer.annotate_frame(frame, evaluated_list)
                                jpeg_snap = visualizer.encode_to_jpeg(violation_frame, quality=85)
                                prefix_name = f"violation-{p_item.get('employee_name', 'worker').replace(' ', '_').lower()}"
                                uploaded_url = supabase_uploader.upload_violation_snapshot(
                                    image_bytes=jpeg_snap,
                                    session_id="live-monitoring",
                                    prefix=prefix_name
                                )
                                logger.info(f"🚨 Live violation snapshot uploaded for {p_item.get('employee_name')}: {uploaded_url}")

                                # Dispatches detection event to Fastify backend database for THIS person
                                backend_client.report_detection_event(
                                    session_id="live-monitoring",
                                    employee_id=p_item.get("employee_id"),
                                    detected_ppe_items=p_item.get("detected_ppe", []),
                                    missing_ppe_items=p_item.get("missing_ppe", []),
                                    snapshot_url=uploaded_url,
                                    confidence=p_item.get("confidence", 0.90)
                                )
                        except Exception as snap_err:
                            logger.error(f"Failed to upload live snapshot for {p_item.get('employee_name')}: {snap_err}")
                cached_evaluated_list = evaluated_list
            else:
                evaluated_list = cached_evaluated_list

            annotated_frame = visualizer.annotate_frame(frame, evaluated_list)
            jpeg_bytes = visualizer.encode_to_jpeg(annotated_frame, quality=60)

            yield (
                b'--frame\r\n'
                b'Content-Type: image/jpeg\r\n\r\n' + jpeg_bytes + b'\r\n'
            )
            time.sleep(0.02)  # ~30-40 FPS delivery
    finally:
        camera.release()

@router.get("/preview")
async def preview_stream(
    source: str = Query("0", description="Camera source index ('0') or RTSP URL"),
    ppe: str = Query("Hardhat,High-Vis Vest", description="Comma-separated required PPE")
):
    """
    Direct live preview stream with real-time AI bounding boxes for testing without creating a DB session.
    """
    required_items = [i.strip() for i in ppe.split(",") if i.strip()]
    return StreamingResponse(
        _generate_preview_mjpeg(source, required_items),
        media_type="multipart/x-mixed-replace; boundary=frame"
    )
