import cv2
import time
import threading
import platform
import re
from typing import Optional, Tuple, Union
import numpy as np
from utils.logger import logger

def normalize_camera_source(src: Union[str, int]) -> Union[str, int]:
    """
    Normalizes camera sources so '0', 'webcam', or accidental 'rtsp://0:554/live'
    all map to the integer device index 0 for the local MacBook / physical webcam.
    Also auto-formats mobile IP camera streams (e.g. converting https:// to http://,
    adding http:// if missing, and appending /video if missing).
    """
    if isinstance(src, int):
        return src
    s = str(src).strip()
    if s.isdigit():
        return int(s)
    low = s.lower()
    if low in ("0", "webcam", "macbook", "camera", "default"):
        return 0
    if "rtsp://0" in low or "rtsp://localhost:554/live" in low or "rtsp://127.0.0.1:554/live" in low:
        return 0

    # If raw IP address is provided without protocol (e.g. 192.168.1.5:8080)
    if re.match(r'^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}', s):
        s = "http://" + s

    # Convert https:// to http:// for local IP streams (IP webcam apps do not support SSL)
    if s.startswith("https://"):
        s = "http://" + s[8:]

    # Append /video if user passed root URL like http://192.168.1.X:8080 or :4747
    if (s.startswith("http://") or s.startswith("https://")) and not s.endswith(("/video", "/mjpeg", "/feed", ".mjpg", ".mp4", ".sdp")):
        if ":8080" in s or ":4747" in s or not any(ext in s for ext in [".", "/"]):
            s = s.rstrip("/") + "/video"

    return s

class ThreadedCamera:
    """
    Dedicated high-speed, zero-buffer video stream grabber.
    Continuously runs `cap.read()` in a background thread, discarding stale queued frames
    so callers always receive the immediate real-time frame with zero buffer lag.
    """

    def __init__(self, src: Union[str, int], width: int = 640, height: int = 480):
        self.src = normalize_camera_source(src)
        self.width = width
        self.height = height
        self.cap: Optional[cv2.VideoCapture] = None
        self.latest_frame: Optional[np.ndarray] = None
        self.stopped = False
        self.lock = threading.Lock()
        self.thread: Optional[threading.Thread] = None
        self._open()

    def _open(self):
        sys_os = platform.system()

        if isinstance(self.src, int):
            if sys_os == "Darwin":
                # macOS AVFoundation native camera backend
                self.cap = cv2.VideoCapture(self.src, cv2.CAP_AVFOUNDATION)
                if not self.cap or not self.cap.isOpened():
                    self.cap = cv2.VideoCapture(self.src)
            elif sys_os == "Windows":
                self.cap = cv2.VideoCapture(self.src, cv2.CAP_DSHOW)
                if not self.cap or not self.cap.isOpened():
                    self.cap = cv2.VideoCapture(self.src)
            else:
                self.cap = cv2.VideoCapture(self.src)
        else:
            self.cap = cv2.VideoCapture(self.src)

        if self.cap and self.cap.isOpened():
            self.cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)
            try:
                if self.width and self.height:
                    self.cap.set(cv2.CAP_PROP_FRAME_WIDTH, self.width)
                    self.cap.set(cv2.CAP_PROP_FRAME_HEIGHT, self.height)
            except Exception:
                pass

            # Warm-up camera sensor (especially on macOS / AVFoundation)
            for _ in range(15):
                ret, frame = self.cap.read()
                if ret and frame is not None and frame.size > 0:
                    self.latest_frame = frame
                    if float(frame.mean()) > 8.0:
                        break
                time.sleep(0.05)

            self.thread = threading.Thread(target=self._update, daemon=True)
            self.thread.start()
            logger.info(f"ThreadedCamera opened successfully for source: {self.src}")
        else:
            logger.warning(f"ThreadedCamera failed to open source: {self.src}")

    def _update(self):
        while not self.stopped:
            if not self.cap or not self.cap.isOpened():
                time.sleep(0.05)
                continue

            ret, frame = self.cap.read()
            if not ret or frame is None:
                time.sleep(0.01)
                continue

            with self.lock:
                self.latest_frame = frame

    def read(self) -> Tuple[bool, Optional[np.ndarray]]:
        """Returns the freshest captured frame without waiting on video buffers."""
        with self.lock:
            if self.latest_frame is None:
                return False, None
            return True, self.latest_frame.copy()

    def is_opened(self) -> bool:
        return self.cap is not None and self.cap.isOpened() and not self.stopped

    def release(self):
        self.stopped = True
        if self.thread and self.thread.is_alive():
            self.thread.join(timeout=1.0)
        if self.cap:
            try:
                self.cap.release()
            except Exception:
                pass
        logger.info(f"ThreadedCamera released for source: {self.src}")
