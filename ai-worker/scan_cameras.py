import os
os.environ["OPENCV_VIDEOIO_PRIORITY_MSMF"] = "0"

import cv2
import time
import sys

# Ensure UTF-8 output
sys.stdout.reconfigure(encoding='utf-8')

def scan_cameras():
    print("--- Scanning for Working Webcams on Windows ---")
    working_indices = []
    
    for idx in range(4):
        print(f"\nTesting camera index {idx} with DirectShow (cv2.CAP_DSHOW)...")
        cap = cv2.VideoCapture(idx, cv2.CAP_DSHOW)
        
        if not cap.isOpened():
            print(f"  [x] Camera index {idx}: Could not open with DirectShow.")
            continue

        time.sleep(0.5)
        ret, frame = cap.read()
        cap.release()
        
        if ret and frame is not None and frame.size > 0:
            h, w = frame.shape[:2]
            mean_val = frame.mean()
            print(f"  [OK] Camera index {idx}: SUCCESS! Resolution: {w}x{h}, Mean Brightness: {mean_val:.1f}")
            working_indices.append(idx)
        else:
            print(f"  [!] Camera index {idx}: Opened, but returned empty frame (ret={ret}).")

    print("\n-------------------------------------------")
    if working_indices:
        print(f"Working Camera Indices found: {working_indices}")
        print(f"Recommended source: '{working_indices[0]}'")
    else:
        print("No working physical webcam responded.")
    print("-------------------------------------------")

if __name__ == "__main__":
    scan_cameras()
