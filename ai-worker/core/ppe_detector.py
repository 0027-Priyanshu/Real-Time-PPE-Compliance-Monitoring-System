import os
import cv2
import numpy as np
from typing import List, Dict, Any, Tuple, Optional
from utils.logger import logger
from config import settings

# Standardized PPE class names used across backend & zone rules
PPE_CLASSES = {
    "hardhat": "Hardhat",
    "helmet": "Hardhat",
    "head_protection": "Hardhat",
    "cap": "Hardhat",
    
    "vest": "Safety Vest",
    "high-vis vest": "Safety Vest",
    "safety_vest": "Safety Vest",
    "safety vest": "Safety Vest",
    "jacket": "Safety Vest",
    
    "goggles": "Safety Glasses",
    "glasses": "Safety Glasses",
    "safety_glasses": "Safety Glasses",
    "safety glasses": "Safety Glasses",
    "safety goggles": "Safety Glasses",
    
    "gloves": "Protective Gloves",
    "protective_gloves": "Protective Gloves",
    
    "boots": "Safety Boots",
    "safety_boots": "Safety Boots",
    "shoes": "Safety Boots",
    
    "mask": "Mask",
    "face_mask": "Mask",
    "dust_mask": "Mask"
}

class PPEDetector:
    """
    YOLOv8/YOLOv11 PPE Vision Engine.
    Detects workers and protective gear, mapping equipment to anatomical body regions (Head, Torso, Feet, Hands).
    """

    def __init__(self, model_path: Optional[str] = None):
        self.model_path = model_path
        self._model = None
        self._class_names = None

    def _ensure_model(self):
        if self._model is not None:
            return
        if not self.model_path:
            candidate_paths = [
                os.path.join(os.path.dirname(__file__), "..", "models", "ppe_yolov8m.pt"),
                os.path.join(os.path.dirname(__file__), "..", "models", "ppe_yolov8n.pt"),
                os.path.join(os.path.dirname(__file__), "..", "models", "yolov8n.pt"),
                os.path.join(os.path.dirname(__file__), "..", "yolov8n.pt"),
                "yolov8n.pt"  # Will auto-download from Ultralytics if not local
            ]
            for cp in candidate_paths:
                if os.path.exists(cp):
                    self.model_path = cp
                    break
            if not self.model_path:
                self.model_path = "yolov8n.pt"

        print(f"[SafeGuard AI] -> Loading YOLOv8 PPE model from {self.model_path}...", flush=True)
        logger.info(f"Loading YOLO PPE Vision Model from: {self.model_path}")
        from ultralytics import YOLO
        self._model = YOLO(self.model_path)
        self._class_names = self._model.names
        logger.info(f"YOLO Model loaded successfully with {len(self._class_names)} classes.")
        print("[SafeGuard AI] ✓ YOLOv8 PPE detection engine ready.", flush=True)

    @property
    def model(self):
        self._ensure_model()
        return self._model

    @property
    def class_names(self):
        self._ensure_model()
        return self._class_names

    def _calculate_iob(self, box_gear: List[float], box_region: List[float]) -> float:
        """
        Calculate Intersection over Box (IoB) = Intersection Area / Gear Area.
        Determines how much of the safety gear resides inside the anatomical body region.
        """
        gx1, gy1, gx2, gy2 = box_gear
        rx1, ry1, rx2, ry2 = box_region

        # Intersection rectangle coordinates
        ix1 = max(gx1, rx1)
        iy1 = max(gy1, ry1)
        ix2 = min(gx2, rx2)
        iy2 = min(gy2, ry2)

        intersection_w = max(0.0, ix2 - ix1)
        intersection_h = max(0.0, iy2 - iy1)
        intersection_area = intersection_w * intersection_h

        gear_area = max(1.0, (gx2 - gx1) * (gy2 - gy1))
        return intersection_area / gear_area

    def _get_anatomical_regions(self, person_box: List[float]) -> Dict[str, List[float]]:
        """
        Splits a person's bounding box into anatomical regions:
        - Head Region: Upper 28%
        - Torso Region: 20% to 70%
        - Feet Region: Bottom 25% (75% to 100%)
        - Hands Region: Mid-low lateral zones
        """
        x1, y1, x2, y2 = person_box
        h = y2 - y1
        w = x2 - x1

        return {
            "head": [x1, y1, x2, y1 + 0.28 * h],
            "eyes": [x1, y1 + 0.08 * h, x2, y1 + 0.38 * h],
            "torso": [x1, y1 + 0.20 * h, x2, y1 + 0.70 * h],
            "feet": [x1, y1 + 0.75 * h, x2, y2],
            "hands": [max(0, x1 - 0.10 * w), y1 + 0.40 * h, x2 + 0.10 * w, y1 + 0.85 * h]
        }

    def _detect_high_vis_vest_color(self, frame_bgr: np.ndarray, person_box: List[float]) -> Optional[Dict[str, Any]]:
        """
        Detects fluorescent high-visibility orange, yellow, or neon safety vest / shirt on person's torso.
        Industry standard color segmentation complementing YOLO.
        """
        h_frame, w_frame = frame_bgr.shape[:2]
        px1, py1, px2, py2 = person_box
        pw = px2 - px1
        ph = py2 - py1

        tx1 = max(0, int(px1 + 0.10 * pw))
        tx2 = min(w_frame, int(px2 - 0.10 * pw))
        ty1 = max(0, int(py1 + 0.22 * ph))
        ty2 = min(h_frame, int(py1 + 0.70 * ph))

        if (tx2 - tx1) < 25 or (ty2 - ty1) < 25:
            return None

        torso_crop = frame_bgr[ty1:ty2, tx1:tx2]
        hsv = cv2.cvtColor(torso_crop, cv2.COLOR_BGR2HSV)

        # High-Vis Safety Orange: Hue [5, 23], Saturation [85, 255], Value [80, 255]
        orange_mask = cv2.inRange(hsv, np.array([5, 85, 80]), np.array([23, 255, 255]))
        # High-Vis Neon Yellow / Lime: Hue [24, 45], Saturation [65, 255], Value [80, 255]
        yellow_mask = cv2.inRange(hsv, np.array([24, 65, 80]), np.array([45, 255, 255]))
        
        combined_mask = cv2.bitwise_or(orange_mask, yellow_mask)
        total_pixels = torso_crop.shape[0] * torso_crop.shape[1]
        active_pixels = int(np.count_nonzero(combined_mask))
        ratio = active_pixels / max(1, total_pixels)

        # Require at least 15% coverage of the torso to be high-vis orange/yellow
        if ratio >= 0.15:
            contours, _ = cv2.findContours(combined_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            if contours:
                c = max(contours, key=cv2.contourArea)
                cx, cy, cw, ch = cv2.boundingRect(c)
                vx1 = max(0, tx1 + cx - 6)
                vy1 = max(0, ty1 + cy - 6)
                vx2 = min(w_frame, tx1 + cx + cw + 6)
                vy2 = min(h_frame, ty1 + cy + ch + 6)
            else:
                vx1, vy1, vx2, vy2 = tx1, ty1, tx2, ty2

            conf = round(min(0.95, 0.60 + ratio * 0.7), 2)
            return {
                "name": "Safety Vest",
                "confidence": conf,
                "box": [float(vx1), float(vy1), float(vx2), float(vy2)],
                "raw_class": "safety vest"
            }
        return None

    def _detect_glasses_on_face(self, frame_bgr: np.ndarray, person_box: List[float]) -> Optional[Dict[str, Any]]:
        """
        Detects eyeglasses or safety goggles on the person's face using eye cascade.
        """
        h_frame, w_frame = frame_bgr.shape[:2]
        px1, py1, px2, py2 = person_box
        pw = px2 - px1
        ph = py2 - py1

        ex1 = max(0, int(px1 + 0.12 * pw))
        ex2 = min(w_frame, int(px2 - 0.12 * pw))
        ey1 = max(0, int(py1 + 0.08 * ph))
        ey2 = min(h_frame, int(py1 + 0.38 * ph))

        if (ex2 - ex1) < 20 or (ey2 - ey1) < 15:
            return None

        try:
            if not hasattr(self, "_eye_cascade"):
                cascade_path = cv2.data.haarcascades + 'haarcascade_eye_tree_eyeglasses.xml'
                self._eye_cascade = cv2.CascadeClassifier(cascade_path)
            
            eye_roi = frame_bgr[ey1:ey2, ex1:ex2]
            gray = cv2.cvtColor(eye_roi, cv2.COLOR_BGR2GRAY)
            eyes = self._eye_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=3, minSize=(14, 14))
            if len(eyes) >= 1:
                gx1 = ex1 + min(e[0] for e in eyes)
                gy1 = ey1 + min(e[1] for e in eyes)
                gx2 = ex1 + max(e[0] + e[2] for e in eyes)
                gy2 = ey1 + max(e[1] + e[3] for e in eyes)
                gx1 = max(0, gx1 - 8)
                gy1 = max(0, gy1 - 6)
                gx2 = min(w_frame, gx2 + 8)
                gy2 = min(h_frame, gy2 + 6)
                return {
                    "name": "Safety Glasses",
                    "confidence": 0.82,
                    "box": [float(gx1), float(gy1), float(gx2), float(gy2)],
                    "raw_class": "safety glasses"
                }
        except Exception:
            pass
        return None

    def detect_and_associate(
        self,
        frame_bgr: np.ndarray,
        confidence_threshold: float = 0.25,
        track: bool = False
    ) -> List[Dict[str, Any]]:
        """
        Runs YOLO inference on a single frame, extracts detected persons & gear,
        and associates gear to each person using anatomical region IoB overlap.

        Returns a list of detected persons with their attached PPE items.
        """
        # Always run native 640px model inference (YOLOv8 was trained on 640).
        # We avoid ByteTrack model.track() across all classes because ByteTrack treats
        # gear inside the person bounding box as duplicate/occluded and drops them.
        results = self.model(
            frame_bgr,
            conf=confidence_threshold,
            imgsz=640,
            verbose=False
        )

        if not results or len(results) == 0:
            return []

        res = results[0]
        boxes = res.boxes

        if boxes is None or len(boxes) == 0:
            return []

        raw_persons = []
        raw_gear_items = []
        negative_items = []

        # 1. Parse all raw detections
        for i, box in enumerate(boxes):
            cls_id = int(box.cls[0])
            raw_cls_name = self.class_names.get(cls_id, "").lower()
            conf = float(box.conf[0])
            xyxy = box.xyxy[0].tolist()  # [x1, y1, x2, y2]
            
            # Extract tracking ID if available
            track_id = int(box.id[0]) if box.id is not None else None

            # Capture negative classes (e.g. 'no-hardhat', 'no-mask', 'no-safety vest')
            if raw_cls_name.startswith("no-") or raw_cls_name.startswith("no_"):
                clean_neg = raw_cls_name.replace("no-", "").replace("no_", "").strip()
                negative_items.append({
                    "name": clean_neg,
                    "box": xyxy,
                    "confidence": conf
                })
                continue

            # Ignore non-PPE background objects
            if raw_cls_name in ("machinery", "vehicle", "safety cone", "traffic light", "chair"):
                continue

            if "person" in raw_cls_name:
                # Require confidence >= 0.45 for persons to discard background wall/furniture false positives
                if conf >= 0.42:
                    raw_persons.append({
                        "track_id": track_id,
                        "box": xyxy,
                        "confidence": conf,
                        "raw_class": raw_cls_name
                    })
            else:
                # Map raw class name to standardized PPE name
                standardized_name = PPE_CLASSES.get(raw_cls_name, raw_cls_name.title())
                # Require confident detection for gear (0.38 for hardhat/caps, 0.50 for safety vest to suppress shirt patterns)
                min_gear_conf = 0.50 if "vest" in raw_cls_name else 0.38
                if conf >= min_gear_conf:
                    raw_gear_items.append({
                        "name": standardized_name,
                        "box": xyxy,
                        "confidence": conf,
                        "raw_class": raw_cls_name
                    })

        # 1.2 Non-Maximum Suppression (NMS) for persons: eliminate duplicate overlapping boxes for the same human
        raw_persons = sorted(raw_persons, key=lambda x: x["confidence"], reverse=True)
        persons = []
        for p in raw_persons:
            p_box = p["box"]
            overlap = False
            for kp in persons:
                k_box = kp["box"]
                ix1 = max(p_box[0], k_box[0])
                iy1 = max(p_box[1], k_box[1])
                ix2 = min(p_box[2], k_box[2])
                iy2 = min(p_box[3], k_box[3])
                inter = max(0.0, ix2 - ix1) * max(0.0, iy2 - iy1)
                area_p = max(1.0, (p_box[2] - p_box[0]) * (p_box[3] - p_box[1]))
                area_k = max(1.0, (k_box[2] - k_box[0]) * (k_box[3] - k_box[1]))
                union = area_p + area_k - inter
                iou = inter / union if union > 0 else 0.0

                cx = (p_box[0] + p_box[2]) / 2.0
                cy = (p_box[1] + p_box[3]) / 2.0
                inside = (k_box[0] <= cx <= k_box[2]) and (k_box[1] <= cy <= k_box[3])

                if iou >= 0.28 or inside:
                    overlap = True
                    break
            if not overlap:
                persons.append(p)

        # 1.3 Negative-Class Cross-Validation: If 'NO-Safety Vest' is detected on torso, discard false positive vest
        gear_items = []
        for g in raw_gear_items:
            g_name_lower = g["name"].lower()
            g_raw = g["raw_class"].lower()
            is_suppressed = False

            for neg in negative_items:
                neg_name = neg["name"].lower()
                neg_box = neg["box"]

                # Check if this negative class matches the gear (e.g. 'safety vest' matches 'vest' or 'safety vest')
                name_match = (neg_name in g_name_lower or g_name_lower in neg_name or neg_name in g_raw)
                if name_match:
                    # Spatial overlap check: MUST overlap with the negative observation on the SAME person/region
                    iob_neg = self._calculate_iob(g["box"], neg_box)
                    if iob_neg >= 0.25:
                        if neg["confidence"] >= (g["confidence"] - 0.10):
                            logger.debug(f"Suppressed false positive '{g['name']}' (conf={g['confidence']:.2f}) due to '{neg['name']}' (conf={neg['confidence']:.2f}, iob={iob_neg:.2f})")
                            is_suppressed = True
                            break

            if not is_suppressed:
                gear_items.append(g)

        # 1.35 Color-based high-vis vest (orange/yellow) and safety glasses detection for each person
        for p in persons:
            vest = self._detect_high_vis_vest_color(frame_bgr, p["box"])
            if vest:
                already_has_vest = any(
                    "vest" in g["name"].lower() and self._calculate_iob(g["box"], vest["box"]) >= 0.20
                    for g in gear_items
                )
                if not already_has_vest:
                    gear_items.append(vest)

            glasses = self._detect_glasses_on_face(frame_bgr, p["box"])
            if glasses:
                already_has_glasses = any(
                    "glass" in g["name"].lower() or "goggle" in g["name"].lower()
                    for g in gear_items
                )
                if not already_has_glasses:
                    gear_items.append(glasses)

        h_frame, w_frame = frame_bgr.shape[:2]

        # 1.5 Handle closeup frames where gear (e.g. hardhat/vest) is detected but full 'Person' body is not
        if not persons and gear_items:
            for g in gear_items:
                gx1, gy1, gx2, gy2 = g["box"]
                gw = gx2 - gx1
                gh = gy2 - gy1
                cx = (gx1 + gx2) / 2.0
                
                # Expand box downward to form person region covering face and upper torso
                pw = max(gw * 2.2, 180.0)
                px1 = max(0.0, cx - pw / 2.0)
                px2 = min(float(w_frame), cx + pw / 2.0)
                py1 = max(0.0, gy1 - 15.0)
                py2 = min(float(h_frame), gy1 + max(gh * 4.2, 320.0))
                
                persons.append({
                    "track_id": None,
                    "box": [px1, py1, px2, py2],
                    "confidence": g["confidence"],
                    "raw_class": "person"
                })

        # 2. Associate gear to detected persons (exclusive assignment to best-matching person)
        person_gear_map = {idx: [] for idx in range(len(persons))}
        
        for g in gear_items:
            g_name = g["name"].lower()
            g_box = g["box"]
            best_person_idx = None
            best_iob = 0.0

            for idx, p in enumerate(persons):
                regions = self._get_anatomical_regions(p["box"])

                # Target appropriate region based on gear type
                if any(k in g_name for k in ["hardhat", "helmet"]):
                    iob_reg = self._calculate_iob(g_box, regions["head"])
                elif any(k in g_name for k in ["glass", "goggle"]):
                    iob_reg = self._calculate_iob(g_box, regions["eyes"])
                elif any(k in g_name for k in ["vest", "jacket"]):
                    iob_reg = self._calculate_iob(g_box, regions["torso"])
                elif any(k in g_name for k in ["boot", "shoe"]):
                    iob_reg = self._calculate_iob(g_box, regions["feet"])
                elif any(k in g_name for k in ["glove"]):
                    iob_reg = self._calculate_iob(g_box, regions["hands"])
                else:
                    iob_reg = 0.0

                iob_full = self._calculate_iob(g_box, p["box"])
                iob = max(iob_reg, iob_full)

                if iob >= 0.20 and iob > best_iob:
                    best_iob = iob
                    best_person_idx = idx

            # Attach this gear item ONLY to the single best matching person
            if best_person_idx is not None:
                person_gear_map[best_person_idx].append({
                    "name": g["name"],
                    "confidence": round(g["confidence"], 3),
                    "box": [round(v, 1) for v in g_box],
                    "iob": round(best_iob, 2)
                })

        output_persons = []
        h_frame, w_frame = frame_bgr.shape[:2]

        for idx, p in enumerate(persons):
            px1, py1, px2, py2 = [int(v) for v in p["box"]]
            px1, py1 = max(0, px1), max(0, py1)
            px2, py2 = min(w_frame, px2), min(h_frame, py2)

            regions = self._get_anatomical_regions(p["box"])
            detected_gear = person_gear_map.get(idx, [])

            # Crop head/face region strictly within person's horizontal bounds with upward headroom
            pw = px2 - px1
            ph = py2 - py1

            # Determine upper boundary of head: check if any head gear (hardhat, helmet, mask, goggles) is detected
            gear_tops = [
                g["box"][1] for g in detected_gear 
                if any(k in g["name"].lower() for k in ["hardhat", "helmet", "cap", "head", "goggles", "mask"])
            ]
            top_y = min(gear_tops) if gear_tops else py1

            # Headroom upward covers forehead/cap while extending down to the chin for reliable ArcFace biometric extraction
            hx1 = max(0, int(px1 - 0.05 * pw))
            hy1 = max(0, int(min(py1 - 0.20 * ph, top_y - 0.05 * ph)))
            hx2 = min(w_frame, int(px2 + 0.05 * pw))
            hy2 = min(h_frame, int(py1 + 0.78 * ph))
            head_crop = frame_bgr[hy1:hy2, hx1:hx2] if (hy2 > hy1 and hx2 > hx1) else None

            output_persons.append({
                "track_id": p["track_id"],
                "box": [round(v, 1) for v in p["box"]],
                "confidence": round(p["confidence"], 3),
                "detected_ppe": [item["name"] for item in detected_gear],
                "ppe_details": detected_gear,
                "head_crop": head_crop
            })

        return output_persons

# Global singleton detector instance
ppe_detector = PPEDetector()
