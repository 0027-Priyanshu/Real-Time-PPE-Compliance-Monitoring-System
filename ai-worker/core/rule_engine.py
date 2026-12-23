import time
from typing import List, Dict, Any, Tuple
from core.tracker import TrackedWorkerState
from utils.logger import logger

def is_gear_match(required_item: str, detected_item: str) -> bool:
    """
    Checks if a detected gear item satisfies a required checklist item.
    Explicitly prevents negative classes ('no-hardhat', 'no-vest') from matching.
    """
    req_l = required_item.strip().lower()
    det_l = detected_item.strip().lower()

    # Negative detections NEVER satisfy a requirement
    if det_l.startswith("no-") or det_l.startswith("no_") or det_l.startswith("no "):
        return False

    # Exact string match
    if req_l == det_l:
        return True

    # Hardhat / Helmet synonyms
    hardhat_synonyms = {"hardhat", "helmet", "safety helmet", "head protection", "cap"}
    if req_l in hardhat_synonyms and det_l in hardhat_synonyms:
        return True

    # High-Vis Vest synonyms
    vest_synonyms = {"high-vis vest", "vest", "safety vest", "safety_vest", "jacket"}
    if any(k in req_l for k in ("vest", "jacket")) and any(k in det_l for k in ("vest", "jacket")):
        return True

    # Goggles / Glasses synonyms
    if any(k in req_l for k in ("goggle", "glasses", "glass", "eye")) and any(k in det_l for k in ("goggle", "glasses", "glass", "eye")):
        return True

    # Gloves synonyms
    if "glove" in req_l and "glove" in det_l:
        return True

    # Boots / Shoes synonyms
    if any(k in req_l for k in ("boot", "shoe")) and any(k in det_l for k in ("boot", "shoe")):
        return True

    # Mask synonyms
    if "mask" in req_l and "mask" in det_l:
        return True

    return False

class ZoneRuleEngine:
    """
    Evaluates worker PPE compliance against mandatory zone requirements
    and enforces anti-spam deduplication cooldowns.
    """

    def __init__(self, default_cooldown_seconds: float = 15.0):
        self.default_cooldown_seconds = default_cooldown_seconds

    def evaluate_compliance(
        self,
        worker_track: TrackedWorkerState,
        detected_gear: List[str],
        required_ppe: List[str],
        cooldown_seconds: float = 15.0
    ) -> Dict[str, Any]:
        """
        Determines compliance for a tracked person.
        
        Returns:
            Dict containing compliance status, missing items, and whether an alert should be dispatched.
        """
        # Fall back to standard mandatory PPE if unconfigured
        effective_required = [r.strip() for r in (required_ppe or []) if r and r.strip()]
        if not effective_required:
            effective_required = ["Hardhat", "Safety Vest"]

        # Filter out any negative detections from detected gear
        valid_detected = [
            g for g in detected_gear 
            if not g.strip().lower().startswith("no-") and not g.strip().lower().startswith("no_")
        ]

        missing_items = []
        for req in effective_required:
            req_clean = req.strip()
            # Match against valid detected items only
            match_found = any(is_gear_match(req_clean, d) for d in valid_detected)
            if not match_found:
                missing_items.append(req_clean)

        is_compliant = (len(missing_items) == 0)
        
        if is_compliant:
            return {
                "is_compliant": True,
                "missing_ppe": [],
                "should_dispatch_alert": False,
                "severity": "Low"
            }

        # Determine severity based on critical items missing
        severity = "High" if any(k in [m.lower() for m in missing_items] for k in ["hardhat", "helmet", "vest"]) else "Medium"

        # Check anti-spam cooldown window
        now = time.time()
        time_since_last = now - worker_track.last_violation_timestamp
        should_dispatch = False

        if time_since_last >= cooldown_seconds:
            should_dispatch = True
            worker_track.last_violation_timestamp = now
            logger.warning(
                f"🚨 [Violation Flagged] Track #{worker_track.track_id} "
                f"(Employee: {worker_track.employee_id or 'Unregistered'}) "
                f"Missing: {missing_items}"
            )

        return {
            "is_compliant": False,
            "missing_ppe": missing_items,
            "should_dispatch_alert": should_dispatch,
            "severity": severity
        }

# Global singleton rule engine
rule_engine = ZoneRuleEngine()
