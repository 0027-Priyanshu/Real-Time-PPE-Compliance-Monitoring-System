import time
from typing import Dict, Any, Optional, List
from utils.logger import logger

def calculate_box_iou(boxA: List[float], boxB: List[float]) -> float:
    xA = max(boxA[0], boxB[0])
    yA = max(boxA[1], boxB[1])
    xB = min(boxA[2], boxB[2])
    yB = min(boxA[3], boxB[3])

    inter_w = max(0.0, xB - xA)
    inter_h = max(0.0, yB - yA)
    inter_area = inter_w * inter_h

    areaA = max(0.0, (boxA[2] - boxA[0]) * (boxA[3] - boxA[1]))
    areaB = max(0.0, (boxB[2] - boxB[0]) * (boxB[3] - boxB[1]))
    union_area = areaA + areaB - inter_area
    if union_area <= 0:
        return 0.0
    return inter_area / union_area

class TrackedWorkerState:
    """
    Maintains persistent state for a single tracked worker across video frames.
    Smooths gear detections over a temporal window and caches biometric identification.
    """

    def __init__(self, track_id: int):
        self.track_id = track_id
        self.first_seen = time.time()
        self.last_seen = time.time()
        self.last_box: Optional[List[float]] = None
        
        # Biometric identity cache (so we don't re-run ArcFace on every single frame)
        self.employee_id: Optional[str] = None
        self.employee_name: Optional[str] = None
        self.face_confidence: float = 0.0
        self.is_identified: bool = False
        self.last_face_check_time: float = 0.0
        self.face_check_interval: float = 1.5
        
        # Temporal smoothing for detected gear
        self.recent_gear_history: List[List[str]] = []
        self.last_violation_timestamp: float = 0.0

    def can_attempt_face_check(self) -> bool:
        """Throttles ArcFace checks so face embedding is not re-computed 30 times a second."""
        if self.is_identified:
            return False
        now = time.time()
        if (now - self.last_face_check_time) >= self.face_check_interval:
            self.last_face_check_time = now
            return True
        return False

    def update_seen(self, box: Optional[List[float]] = None):
        self.last_seen = time.time()
        if box:
            self.last_box = box

    def set_identity(self, employee_id: str, employee_name: Optional[str] = None, confidence: float = 0.0):
        self.employee_id = str(employee_id)
        if employee_name and str(employee_name).strip():
            self.employee_name = str(employee_name).strip()
        elif not self.employee_name:
            self.employee_name = str(employee_id)
        self.face_confidence = confidence
        self.is_identified = True
        logger.info(f"Locked in biometric identity for Track #{self.track_id}: {self.employee_name} ({confidence:.2f})")

    def add_gear_observation(self, gear_list: List[str], max_history: int = 5):
        self.recent_gear_history.append(gear_list)
        if len(self.recent_gear_history) > max_history:
            self.recent_gear_history.pop(0)

    def get_smoothed_gear(self, threshold_ratio: float = 0.40) -> List[str]:
        """
        Returns PPE items that were observed in at least `threshold_ratio` of recent frames.
        Eliminates single-frame blinks or detection noise.
        """
        if not self.recent_gear_history:
            return []

        counts: Dict[str, int] = {}
        total_frames = len(self.recent_gear_history)

        for frame_gear in self.recent_gear_history:
            for item in set(frame_gear):
                counts[item] = counts.get(item, 0) + 1

        smoothed = [
            item for item, count in counts.items()
            if (count / total_frames) >= threshold_ratio
        ]
        return smoothed


class WorkerTrackerManager:
    """
    Global manager for active tracks in a video monitoring session.
    Preserves worker identities across frames using clean sequential track IDs
    and robust spatial IoU / center distance matching.
    Each person in the frame maintains an independent state and identity.
    """

    def __init__(self, track_ttl_seconds: float = 8.0):
        self.active_tracks: Dict[int, TrackedWorkerState] = {}
        self.track_ttl_seconds = track_ttl_seconds
        self._next_track_id: int = 1

    def get_or_create(
        self,
        track_id: Optional[int],
        box: Optional[List[float]] = None,
        claimed_ids: Optional[set] = None
    ) -> TrackedWorkerState:
        now = time.time()
        claimed = claimed_ids if claimed_ids is not None else set()

        # 1. Direct hit with existing active positive track ID (if not already claimed in this frame)
        if track_id is not None and track_id > 0 and track_id in self.active_tracks and track_id not in claimed:
            track = self.active_tracks[track_id]
            track.update_seen(box)
            return track

        # 2. Spatial overlap & proximity association with existing unclaimed tracks
        if box is not None and len(self.active_tracks) > 0:
            best_track = None
            best_score = -1.0

            bx1, by1, bx2, by2 = box
            bc_x = (bx1 + bx2) / 2.0
            bc_y = (by1 + by2) / 2.0
            diag = max(1.0, ((bx2 - bx1)**2 + (by2 - by1)**2)**0.5)

            for t in self.active_tracks.values():
                if t.track_id in claimed:
                    continue  # This track is already claimed by another person in the current frame
                if t.last_box:
                    iou = calculate_box_iou(box, t.last_box)
                    tx1, ty1, tx2, ty2 = t.last_box
                    tc_x = (tx1 + tx2) / 2.0
                    tc_y = (ty1 + ty2) / 2.0
                    dist = ((bc_x - tc_x)**2 + (bc_y - tc_y)**2)**0.5
                    norm_dist = dist / diag
                    
                    # Proximity and IoU score (require decent spatial overlap or close proximity)
                    score = iou + max(0.0, 1.0 - norm_dist)
                    if score > best_score and (iou >= 0.18 or norm_dist <= 0.40):
                        best_score = score
                        best_track = t

            if best_track is not None:
                best_track.update_seen(box)
                return best_track

        # 3. Create fresh independent track with clean sequential ID
        if track_id is not None and track_id > 0:
            tid = track_id
        else:
            tid = self._next_track_id
            self._next_track_id += 1

        new_track = TrackedWorkerState(track_id=tid)
        new_track.update_seen(box)
        self.active_tracks[tid] = new_track
        return new_track

    def cleanup_stale_tracks(self):
        """Remove tracks not seen within TTL window."""
        now = time.time()
        stale_ids = [
            tid for tid, t in self.active_tracks.items()
            if (now - t.last_seen) > self.track_ttl_seconds
        ]
        for tid in stale_ids:
            del self.active_tracks[tid]
