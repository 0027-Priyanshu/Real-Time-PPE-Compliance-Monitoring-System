import requests
from typing import List, Optional, Dict, Any
from utils.logger import logger
from config import settings

class BackendClient:
    """
    HTTP client for communicating AI detections and violation triggers to the Fastify Backend.
    """

    def __init__(self):
        self.base_url = settings.BACKEND_URL.rstrip('/')
        self.api_key = settings.AI_SERVICE_API_KEY

    def _get_headers(self) -> Dict[str, str]:
        headers = {
            "Content-Type": "application/json",
            "Authorization": "Bearer dev-admin-token"
        }
        if self.api_key:
            headers["X-API-Key"] = self.api_key
        return headers

    def report_detection_event(
        self,
        session_id: str,
        employee_id: Optional[str],
        detected_ppe_items: List[str],
        missing_ppe_items: Optional[List[str]] = None,
        snapshot_url: Optional[str] = None,
        confidence: float = 0.90,
        identification_method: str = "face"
    ) -> Optional[Dict[str, Any]]:
        """
        Sends an AI detection payload to Fastify Backend (POST /api/detections).
        Backend automatically cross-references zone rules, creates violations in DB,
        and broadcasts dashboard notifications.
        """
        url = f"{self.base_url}/detections"
        payload = {
            "session_id": session_id,
            "employee_id": employee_id,
            "identification_method": identification_method,
            "snapshot_storage_path": snapshot_url,
            "confidence": confidence,
            "detected_ppe_items": detected_ppe_items,
            "missing_ppe_items": missing_ppe_items or []
        }

        try:
            res = requests.post(url, json=payload, headers=self._get_headers(), timeout=5)
            if res.status_code in (200, 201):
                data = res.json()
                logger.info(
                    f"Reported detection to backend for session {session_id[:8]}... | Status: {data.get('complianceStatus', 'OK')}"
                )
                return data
            else:
                logger.warning(f"Backend returned status {res.status_code}: {res.text}")
                return None
        except Exception as e:
            logger.error(f"Failed to dispatch detection to backend ({url}): {e}")
            return None

# Global singleton client
backend_client = BackendClient()
