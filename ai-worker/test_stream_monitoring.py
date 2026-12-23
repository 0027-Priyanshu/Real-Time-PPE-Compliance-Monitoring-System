import os
import time
import json
import cv2
import numpy as np
from fastapi.testclient import TestClient
from main import app
from core.ppe_detector import ppe_detector
from core.rule_engine import rule_engine
from core.tracker import TrackedWorkerState
from utils.visualizer import visualizer

client = TestClient(app)

def test_direct_ppe_detection():
    print("\n--- [Test 1] Testing Direct YOLO PPE Detection & Anatomical Association ---")
    test_img = np.zeros((480, 640, 3), dtype=np.uint8)
    test_img[:] = (240, 240, 240)
    
    # Draw simple human silhouette
    cv2.circle(test_img, (320, 100), 40, (50, 50, 50), -1)
    cv2.rectangle(test_img, (280, 140), (360, 340), (80, 80, 80), -1)
    cv2.line(test_img, (300, 340), (300, 440), (50, 50, 50), 12)
    cv2.line(test_img, (340, 340), (340, 440), (50, 50, 50), 12)

    # Run PPE detector
    results = ppe_detector.detect_and_associate(test_img, confidence_threshold=0.25)
    print(f"✅ YOLO PPE Inference executed without error. Persons detected: {len(results)}")
    
    # Test Rule Engine evaluation
    dummy_track = TrackedWorkerState(track_id=1)
    eval_result = rule_engine.evaluate_compliance(
        worker_track=dummy_track,
        detected_gear=[],
        required_ppe=["Hardhat", "High-Vis Vest"]
    )
    print("Rule Engine Test Evaluation:")
    print(f"  Compliant: {eval_result['is_compliant']}")
    print(f"  Missing PPE: {eval_result['missing_ppe']}")
    print(f"  Severity: {eval_result['severity']}")
    print(f"  Should Dispatch Alert: {eval_result['should_dispatch_alert']}")
    
    # Test Visualizer
    annotated = visualizer.annotate_frame(
        test_img,
        [{
            "box": [280, 60, 360, 440],
            "track_id": 1,
            "employee_name": "John Doe",
            "is_compliant": False,
            "missing_ppe": ["Hardhat"],
            "ppe_details": []
        }]
    )
    jpeg_bytes = visualizer.encode_to_jpeg(annotated)
    print(f"✅ Snapshot Visualizer generated JPEG evidence: {len(jpeg_bytes)} bytes")
    return True

def test_stream_api_lifecycle():
    print("\n--- [Test 2] Testing Stream API Lifecycle (Start, Active, Stop) ---")
    session_id = "test-session-uuid-001"
    
    # 1. Health check
    health_res = client.get("/health")
    print(f"Health Status: {health_res.status_code}")
    print(json.dumps(health_res.json(), indent=2))
    
    # 2. Start Stream
    start_payload = {
        "session_id": session_id,
        "camera_id": "cam-gate-01",
        "rtsp_url": "0",
        "zone_id": "zone-hazardous-a",
        "required_ppe": ["Hardhat", "High-Vis Vest"],
        "frame_interval_seconds": 2.0
    }
    
    start_res = client.post("/api/v1/stream/start", json=start_payload)
    print(f"Start Stream Response: {start_res.status_code}")
    print(json.dumps(start_res.json(), indent=2))
    
    time.sleep(0.5)
    
    # 3. Check Active Streams
    active_res = client.get("/api/v1/stream/active")
    print(f"Active Streams Response: {active_res.status_code}")
    print(json.dumps(active_res.json(), indent=2))
    
    # 4. Stop Stream
    stop_payload = {"session_id": session_id}
    stop_res = client.post("/api/v1/stream/stop", json=stop_payload)
    print(f"Stop Stream Response: {stop_res.status_code}")
    print(json.dumps(stop_res.json(), indent=2))

if __name__ == "__main__":
    test_direct_ppe_detection()
    test_stream_api_lifecycle()
