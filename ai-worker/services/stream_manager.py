from typing import Dict, Any, List, Optional
from core.rtsp_stream import CameraStreamProcessor
from utils.logger import logger

class StreamManager:
    """
    Registry and lifecycle controller for active camera monitoring streams.
    """

    def __init__(self):
        self.active_processors: Dict[str, CameraStreamProcessor] = {}

    def start_stream(
        self,
        session_id: str,
        camera_id: str,
        rtsp_url: str,
        zone_id: Optional[str] = None,
        required_ppe: Optional[List[str]] = None,
        frame_interval_seconds: float = 1.0
    ) -> Dict[str, Any]:
        """Starts or restarts monitoring for a camera session."""
        # Clean up any existing streams on this session OR this camera hardware to prevent dual capture conflicts
        for existing_sid, proc in list(self.active_processors.items()):
            if existing_sid == session_id or proc.camera_id == camera_id or proc.rtsp_url == rtsp_url:
                logger.info(f"Stopping conflicting active processor for camera {camera_id} (Session: {existing_sid}) before starting new session {session_id}")
                self.stop_stream(existing_sid)

        processor = CameraStreamProcessor(
            session_id=session_id,
            camera_id=camera_id,
            rtsp_url=rtsp_url,
            zone_id=zone_id,
            required_ppe=required_ppe,
            frame_interval_seconds=frame_interval_seconds
        )
        processor.start()
        self.active_processors[session_id] = processor

        return {
            "session_id": session_id,
            "camera_id": camera_id,
            "status": "active",
            "frame_interval_seconds": frame_interval_seconds
        }

    def stop_stream(self, session_id: str) -> bool:
        """Stops a monitoring stream."""
        processor = self.active_processors.get(session_id)
        if not processor:
            logger.warning(f"No active stream found with session ID: {session_id}")
            return False

        processor.stop()
        del self.active_processors[session_id]
        return True

    def get_active_streams(self) -> List[Dict[str, Any]]:
        """Returns metadata for all running camera streams."""
        result = []
        for sid, p in self.active_processors.items():
            result.append({
                "session_id": sid,
                "camera_id": p.camera_id,
                "rtsp_url": p.rtsp_url,
                "zone_id": p.zone_id,
                "required_ppe": p.required_ppe,
                "total_frames_processed": p.total_frames_processed,
                "total_violations_flagged": p.total_violations_flagged,
                "is_running": p.running
            })
        return result

    def get_stream_generator(self, session_id: str):
        """Returns the MJPEG frame generator for an active stream session."""
        processor = self.active_processors.get(session_id)
        if not processor or not processor.running:
            return None
        return processor.iter_mjpeg_frames()

    def stop_all(self):
        """Stops all streams gracefully (called on server shutdown)."""
        logger.info("Stopping all active camera streams...")
        for sid in list(self.active_processors.keys()):
            self.stop_stream(sid)

# Global singleton stream manager
stream_manager = StreamManager()
