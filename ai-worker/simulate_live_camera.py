import os
os.environ["OPENCV_VIDEOIO_PRIORITY_MSMF"] = "0"

import cv2
import time
import argparse
from core.ppe_detector import ppe_detector
from core.tracker import WorkerTrackerManager
from core.rule_engine import rule_engine
from core.employee_registry import biometric_registry
from utils.visualizer import visualizer
from utils.logger import logger

def run_live_simulation(video_source: str = "0", required_ppe: list = None):
    if required_ppe is None:
        required_ppe = ["Hardhat", "High-Vis Vest"]

    logger.info("=" * 60)
    logger.info("Starting SafeGuard AI Live Camera Simulation")
    logger.info(f"Source: {video_source}")
    logger.info(f"Required PPE Rules: {required_ppe}")
    logger.info("Press 'q' in the video window to exit.")
    logger.info("=" * 60)

    # Sync any registered employee vectors from backend if online
    biometric_registry.sync_from_backend()

    is_num = str(video_source).strip().isdigit()
    source = int(video_source) if is_num else video_source
    
    if is_num or isinstance(source, int):
        cap = cv2.VideoCapture(source, cv2.CAP_DSHOW)
        if not cap.isOpened():
            cap = cv2.VideoCapture(source)
    else:
        cap = cv2.VideoCapture(source)

    if not cap.isOpened():
        logger.error(f"Cannot open video source: {video_source}")
        return

    tracker_manager = WorkerTrackerManager()
    fps_start_time = time.time()
    fps_frame_count = 0
    fps = 0.0

    window_name = "SafeGuard AI - Live PPE & Biometric Vision Stream"
    cv2.namedWindow(window_name, cv2.WINDOW_NORMAL)

    try:
        while True:
            ret, frame = cap.read()
            if not ret or frame is None:
                logger.warning("Stream ended or frame not received.")
                break

            fps_frame_count += 1
            if time.time() - fps_start_time >= 1.0:
                fps = fps_frame_count / (time.time() - fps_start_time)
                fps_frame_count = 0
                fps_start_time = time.time()

            # 1. Detect Persons & Associate Gear (YOLO + ByteTrack)
            detected_persons = ppe_detector.detect_and_associate(
                frame,
                confidence_threshold=0.40,
                track=True
            )

            evaluated_list = []
            for p in detected_persons:
                track_id = p["track_id"]
                worker_state = tracker_manager.get_or_create(track_id)

                # Live biometric matching
                if not worker_state.is_identified and p.get("head_crop") is not None:
                    match = biometric_registry.identify_crop(p["head_crop"])
                    if match:
                        worker_state.set_identity(
                            employee_id=match["employee_id"],
                            employee_name=match["name"],
                            confidence=match["similarity"]
                        )

                worker_state.add_gear_observation(p["detected_ppe"])
                smoothed_gear = worker_state.get_smoothed_gear()

                # Zone rule evaluation
                eval_res = rule_engine.evaluate_compliance(
                    worker_track=worker_state,
                    detected_gear=smoothed_gear,
                    required_ppe=required_ppe,
                    cooldown_seconds=15.0
                )

                evaluated_list.append({
                    **p,
                    "is_compliant": eval_res["is_compliant"],
                    "missing_ppe": eval_res["missing_ppe"],
                    "employee_name": worker_state.employee_name or f"Worker #{track_id}"
                })

            # 2. Render visual annotations
            annotated_frame = visualizer.annotate_frame(frame, evaluated_list)

            # 3. Draw Header HUD (FPS + Info)
            h, w = annotated_frame.shape[:2]
            cv2.rectangle(annotated_frame, (0, 0), (w, 38), (15, 15, 15), -1)
            hud_text = f"SafeGuard AI | FPS: {fps:.1f} | Monitored Workers: {len(detected_persons)} | Rules: {', '.join(required_ppe)}"
            cv2.putText(annotated_frame, hud_text, (16, 25), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 255, 200), 2)

            cv2.imshow(window_name, annotated_frame)

            if cv2.waitKey(1) & 0xFF == ord('q'):
                logger.info("User closed simulation window.")
                break

    finally:
        cap.release()
        cv2.destroyAllWindows()
        logger.info("Simulation closed successfully.")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="SafeGuard AI Live Camera Simulation")
    parser.add_argument("--source", type=str, default="0", help="Video source (0 for webcam, rtsp://... or video.mp4)")
    parser.add_argument("--ppe", type=str, default="Hardhat,High-Vis Vest", help="Comma-separated required PPE items")
    args = parser.parse_args()

    required_items = [i.strip() for i in args.ppe.split(",") if i.strip()]
    run_live_simulation(video_source=args.source, required_ppe=required_items)
