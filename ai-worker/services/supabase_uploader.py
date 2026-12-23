import time
import uuid
import os
from typing import Optional
from utils.logger import logger
from config import settings

class SupabaseUploader:
    """
    Asynchronous uploader for snapshot evidence images to Supabase Storage.
    """

    def __init__(self):
        self.client = None
        self.target_bucket = settings.SUPABASE_VIOLATIONS_BUCKET
        self._init_client()

    def _init_client(self):
        if settings.SUPABASE_URL and settings.SUPABASE_SERVICE_ROLE_KEY:
            try:
                from supabase import create_client
                self.client = create_client(
                    settings.SUPABASE_URL,
                    settings.SUPABASE_SERVICE_ROLE_KEY
                )
                try:
                    buckets = self.client.storage.list_buckets()
                    b_names = [b.name for b in buckets] if buckets else []
                    logger.info(f"Supabase storage buckets available: {b_names}")
                    if self.target_bucket not in b_names:
                        if "violations" in b_names:
                            self.target_bucket = "violations"
                        elif "violation-snapshots" in b_names:
                            self.target_bucket = "violation-snapshots"
                except Exception as b_err:
                    logger.warning(f"Could not check remote bucket list: {b_err}")

                logger.info(f"Supabase storage client initialized with target bucket '{self.target_bucket}'.")
            except Exception as e:
                logger.warning(f"Failed to initialize Supabase client: {e}")
        else:
            logger.info("Supabase credentials not configured in AI Worker .env. Local snapshots will be saved.")

    def upload_violation_snapshot(
        self,
        image_bytes: bytes,
        session_id: str,
        prefix: str = "violation"
    ) -> Optional[str]:
        """
        Uploads JPEG byte buffer to Supabase Storage bucket.
        Returns public URL or relative storage path.
        """
        timestamp_str = time.strftime("%Y%m%d-%H%M%S")
        unique_suffix = str(uuid.uuid4())[:8]
        filename = f"{session_id}/{prefix}-{timestamp_str}-{unique_suffix}.jpg"

        if self.client:
            # Try primary target bucket, with fallback to alternative names
            candidate_buckets = [self.target_bucket]
            for candidate in ["violations", "violation-snapshots"]:
                if candidate not in candidate_buckets:
                    candidate_buckets.append(candidate)

            for b in candidate_buckets:
                try:
                    self.client.storage.from_(b).upload(
                        path=filename,
                        file=image_bytes,
                        file_options={"content-type": "image/jpeg", "upsert": "true"}
                    )
                    public_url = self.client.storage.from_(b).get_public_url(filename)
                    logger.info(f"Uploaded violation snapshot to Supabase ({b}): {public_url}")
                    return public_url
                except Exception as e:
                    logger.warning(f"Upload to bucket '{b}' failed ({e}), checking fallback...")

        # Local fallback if Supabase not reachable / offline
        local_dir = os.path.join(os.path.dirname(__file__), "..", "snapshots", str(session_id))
        os.makedirs(local_dir, exist_ok=True)
        local_path = os.path.join(local_dir, f"{prefix}-{timestamp_str}-{unique_suffix}.jpg")
        try:
            with open(local_path, "wb") as f:
                f.write(image_bytes)
            logger.info(f"Saved snapshot locally at: {local_path}")
            return local_path
        except Exception as local_err:
            logger.error(f"Failed to save snapshot locally: {local_err}")
            return None

# Global singleton uploader instance
supabase_uploader = SupabaseUploader()
