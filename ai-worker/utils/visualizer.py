import cv2
import numpy as np
from typing import List, Dict, Any, Optional

# Color definitions (BGR)
COLOR_GREEN = (46, 204, 113)    # Safe / Compliant
COLOR_RED = (41, 41, 231)       # Violation / Missing PPE
COLOR_ORANGE = (0, 165, 255)    # Warning
COLOR_DARK = (20, 20, 20)
COLOR_WHITE = (255, 255, 255)

class SnapshotVisualizer:
    """
    Renders high-contrast bounding boxes, compliance badges, and employee tags onto video frames.
    """

    @staticmethod
    def draw_rounded_rectangle(
        img: np.ndarray,
        pt1: tuple,
        pt2: tuple,
        color: tuple,
        thickness: int = 2,
        corner_radius: int = 10
    ):
        """Draws aesthetic rounded corner bounding box with safe fallback to standard rectangle."""
        x1, y1 = pt1
        x2, y2 = pt2
        
        if x2 <= x1 or y2 <= y1:
            return
        
        max_radius = min((x2 - x1) // 3, (y2 - y1) // 3)
        if corner_radius > max_radius:
            corner_radius = max_radius
            
        if corner_radius < 3:
            cv2.rectangle(img, (x1, y1), (x2, y2), color, thickness)
            return
        
        # Draw straight segments
        cv2.line(img, (x1 + corner_radius, y1), (x2 - corner_radius, y1), color, thickness)
        cv2.line(img, (x1 + corner_radius, y2), (x2 - corner_radius, y2), color, thickness)
        cv2.line(img, (x1, y1 + corner_radius), (x1, y2 - corner_radius), color, thickness)
        cv2.line(img, (x2, y1 + corner_radius), (x2, y2 - corner_radius), color, thickness)
        
        # Corner arcs
        cv2.ellipse(img, (x1 + corner_radius, y1 + corner_radius), (corner_radius, corner_radius), 180, 0, 90, color, thickness)
        cv2.ellipse(img, (x2 - corner_radius, y1 + corner_radius), (corner_radius, corner_radius), 270, 0, 90, color, thickness)
        cv2.ellipse(img, (x1 + corner_radius, y2 - corner_radius), (corner_radius, corner_radius), 90, 0, 90, color, thickness)
        cv2.ellipse(img, (x2 - corner_radius, y2 - corner_radius), (corner_radius, corner_radius), 0, 0, 90, color, thickness)

    @classmethod
    def annotate_frame(
        cls,
        frame: np.ndarray,
        evaluated_persons: List[Dict[str, Any]],
        zone_id: Optional[str] = None
    ) -> np.ndarray:
        """
        Draws high-contrast adaptive bounding boxes, badges, and labels on a copy of the frame.
        Scales line thickness and fonts dynamically for all resolutions (from 480p to 1080p phone cameras).
        """
        annotated = frame.copy()
        h_frame, w_frame = frame.shape[:2]
        
        # Dynamic scale based on frame resolution
        scale = max(1.0, min(h_frame, w_frame) / 480.0)
        box_thickness = max(2, int(round(2.5 * scale)))
        box_radius = max(4, int(round(8.0 * scale)))
        font_scale = 0.55 * scale
        font_thick = max(1, int(round(2.0 * scale)))
        
        # Subtle AI status pill in top-left corner
        pill_w = int(210 * scale)
        pill_h = int(24 * scale)
        cv2.rectangle(annotated, (10, 10), (10 + pill_w, 10 + pill_h), (20, 24, 34), -1)
        dot_color = COLOR_GREEN if evaluated_persons else COLOR_ORANGE
        cv2.circle(annotated, (20, 10 + pill_h // 2), int(4 * scale), dot_color, -1)
        hud_text = f"AI VISION ACTIVE | Workers: {len(evaluated_persons)}"
        cv2.putText(
            annotated,
            hud_text,
            (30, 10 + pill_h // 2 + int(4 * scale)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.38 * scale,
            COLOR_WHITE,
            1
        )
        
        for person in evaluated_persons:
            p_box = [int(v) for v in person["box"]]
            px1, py1, px2, py2 = p_box
            px1, py1 = max(0, px1), max(0, py1)
            px2, py2 = min(w_frame, px2), min(h_frame, py2)

            is_compliant = person.get("is_compliant", True)
            missing_ppe = person.get("missing_ppe", [])
            track_id = person.get("track_id")
            emp_name = person.get("employee_name") or (f"Worker #{track_id}" if track_id else "Worker")
            
            box_color = COLOR_GREEN if is_compliant else COLOR_RED
            
            # 1. Draw Person Bounding Box
            cls.draw_rounded_rectangle(annotated, (px1, py1), (px2, py2), box_color, thickness=box_thickness, corner_radius=box_radius)

            # 2. Draw Top Tag Badge (Name + Track ID) with top-edge clipping prevention
            badge_text = f"{emp_name} | {'SAFE' if is_compliant else 'VIOLATION'}"
            (tw, th), _ = cv2.getTextSize(badge_text, cv2.FONT_HERSHEY_SIMPLEX, font_scale, font_thick)
            bh = th + int(12 * scale)
            bw = tw + int(16 * scale)
            
            if py1 >= bh + 4:
                badge_y1 = py1 - bh
                badge_y2 = py1
                text_y = py1 - int(6 * scale)
            else:
                badge_y1 = py1
                badge_y2 = py1 + bh
                text_y = py1 + th + int(5 * scale)

            cv2.rectangle(annotated, (px1, badge_y1), (min(w_frame, px1 + bw), badge_y2), box_color, -1)
            cv2.putText(annotated, badge_text, (px1 + int(8 * scale), text_y), cv2.FONT_HERSHEY_SIMPLEX, font_scale, COLOR_WHITE, font_thick)

            # 3. Draw Missing Gear List (if violation)
            if not is_compliant and missing_ppe:
                warn_text = f"MISSING: {', '.join(missing_ppe)}"
                (mw, mh), _ = cv2.getTextSize(warn_text, cv2.FONT_HERSHEY_SIMPLEX, font_scale * 0.9, font_thick)
                m_h = mh + int(10 * scale)
                m_w = mw + int(16 * scale)
                warn_y1 = py2 if (py2 + m_h <= h_frame) else max(0, py2 - m_h)
                warn_y2 = min(h_frame, warn_y1 + m_h)
                cv2.rectangle(annotated, (px1, warn_y1), (min(w_frame, px1 + m_w), warn_y2), COLOR_RED, -1)
                cv2.putText(annotated, warn_text, (px1 + int(8 * scale), warn_y1 + mh + int(4 * scale)), cv2.FONT_HERSHEY_SIMPLEX, font_scale * 0.9, COLOR_WHITE, font_thick)

            # 4. Draw Detected PPE Gear Boxes (thick border + clear visible badge)
            for gear in person.get("ppe_details", []):
                gx1, gy1, gx2, gy2 = [int(v) for v in gear["box"]]
                gx1, gy1 = max(0, gx1), max(0, gy1)
                gx2, gy2 = min(w_frame, gx2), min(h_frame, gy2)
                
                gear_thick = max(2, int(round(2.2 * scale)))
                gear_radius = max(3, int(round(6.0 * scale)))
                cls.draw_rounded_rectangle(annotated, (gx1, gy1), (gx2, gy2), COLOR_GREEN, thickness=gear_thick, corner_radius=gear_radius)
                
                gear_label = f"✓ {gear['name']}"
                g_font_scale = 0.50 * scale
                g_font_thick = max(1, int(round(2.0 * scale)))
                (gw, gh), _ = cv2.getTextSize(gear_label, cv2.FONT_HERSHEY_SIMPLEX, g_font_scale, g_font_thick)
                gb_h = gh + int(8 * scale)
                gb_w = gw + int(12 * scale)
                
                if gy1 >= gb_h + 4:
                    gb_y1 = gy1 - gb_h
                    gb_y2 = gy1
                    gt_y = gy1 - int(4 * scale)
                else:
                    gb_y1 = gy1
                    gb_y2 = gy1 + gb_h
                    gt_y = gy1 + gh + int(3 * scale)

                cv2.rectangle(annotated, (gx1, gb_y1), (min(w_frame, gx1 + gb_w), gb_y2), COLOR_GREEN, -1)
                cv2.putText(annotated, gear_label, (gx1 + int(6 * scale), gt_y), cv2.FONT_HERSHEY_SIMPLEX, g_font_scale, COLOR_WHITE, g_font_thick)

            # 5. Draw red indicator boxes on body regions for missing required PPE
            if not is_compliant and missing_ppe:
                pw = px2 - px1
                ph = py2 - py1
                missing_lower = [m.lower() for m in missing_ppe]
                
                # Missing Hardhat indicator
                if any(k in m for m in missing_lower for k in ["hardhat", "helmet", "cap"]):
                    mh_x1 = max(0, int(px1 + 0.15 * pw))
                    mh_x2 = min(w_frame, int(px2 - 0.15 * pw))
                    mh_y1 = max(0, int(py1))
                    mh_y2 = min(h_frame, int(py1 + 0.22 * ph))
                    if mh_x2 > mh_x1 and mh_y2 > mh_y1:
                        cv2.rectangle(annotated, (mh_x1, mh_y1), (mh_x2, mh_y2), COLOR_RED, 1)
                        cls._draw_small_badge(annotated, "✗ No Hardhat", mh_x1, mh_y1, COLOR_RED, scale)

                # Missing Safety Vest indicator
                if any(k in m for m in missing_lower for k in ["vest", "jacket"]):
                    mv_x1 = max(0, int(px1 + 0.10 * pw))
                    mv_x2 = min(w_frame, int(px2 - 0.10 * pw))
                    mv_y1 = max(0, int(py1 + 0.28 * ph))
                    mv_y2 = min(h_frame, int(py1 + 0.65 * ph))
                    if mv_x2 > mv_x1 and mv_y2 > mv_y1:
                        cv2.rectangle(annotated, (mv_x1, mv_y1), (mv_x2, mv_y2), COLOR_RED, 1)
                        cls._draw_small_badge(annotated, "✗ No Vest", mv_x1, mv_y1, COLOR_RED, scale)

                # Missing Glasses indicator
                if any(k in m for m in missing_lower for k in ["glass", "goggle"]):
                    mg_x1 = max(0, int(px1 + 0.18 * pw))
                    mg_x2 = min(w_frame, int(px2 - 0.18 * pw))
                    mg_y1 = max(0, int(py1 + 0.10 * ph))
                    mg_y2 = min(h_frame, int(py1 + 0.26 * ph))
                    if mg_x2 > mg_x1 and mg_y2 > mg_y1:
                        cv2.rectangle(annotated, (mg_x1, mg_y1), (mg_x2, mg_y2), COLOR_RED, 1)
                        cls._draw_small_badge(annotated, "✗ No Glasses", mg_x1, mg_y1, COLOR_RED, scale)

        return annotated

    @staticmethod
    def _draw_small_badge(img: np.ndarray, text: str, x: int, y: int, color: tuple, scale: float):
        f_scale = 0.40 * scale
        (tw, th), _ = cv2.getTextSize(text, cv2.FONT_HERSHEY_SIMPLEX, f_scale, 1)
        bx1 = x
        by1 = max(0, y - th - 4)
        bx2 = min(img.shape[1], x + tw + 6)
        by2 = min(img.shape[0], y)
        cv2.rectangle(img, (bx1, by1), (bx2, by2), color, -1)
        cv2.putText(img, text, (bx1 + 3, by2 - 2), cv2.FONT_HERSHEY_SIMPLEX, f_scale, COLOR_WHITE, 1)

    @staticmethod
    def encode_to_jpeg(frame: np.ndarray, quality: int = 85) -> bytes:
        """Encodes frame into in-memory JPEG byte buffer."""
        encode_param = [int(cv2.IMWRITE_JPEG_QUALITY), quality]
        success, buffer = cv2.imencode('.jpg', frame, encode_param)
        if not success:
            raise ValueError("Failed to encode frame to JPEG format")
        return buffer.tobytes()

visualizer = SnapshotVisualizer()
