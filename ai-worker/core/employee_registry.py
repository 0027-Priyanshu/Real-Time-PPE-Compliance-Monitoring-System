import os
import time
import json
import requests
import numpy as np
from typing import List, Dict, Any, Optional
from core.face_recognizer import face_engine
from utils.logger import logger
from config import settings

class EmployeeBiometricRegistry:
    """
    In-memory vector store of enrolled employee ArcFace embeddings.
    Allows sub-millisecond facial identification on live camera frames.
    """

    def __init__(self, match_threshold: float = 0.40):
        self.enrolled_workers: List[Dict[str, Any]] = []
        self.match_threshold = match_threshold
        self.last_sync_time = 0.0
        # Automatically pre-load known enrolled employees from cache so biometrics are ready even before backend is started
        self.load_from_cache()

    def _save_cache(self):
        try:
            cache_path = os.path.join(os.path.dirname(__file__), "..", "models", "enrolled_faces_cache.json")
            to_save = []
            for w in self.enrolled_workers:
                to_save.append({
                    "employee_id": w["employee_id"],
                    "name": w["name"],
                    "designation": w.get("designation"),
                    "department": w.get("department"),
                    "embedding": w["embedding_np"].tolist()
                })
            with open(cache_path, "w") as fp:
                json.dump(to_save, fp)
        except Exception as e:
            logger.debug(f"Could not persist face cache: {e}")

    def load_from_cache(self) -> int:
        candidate_paths = [
            os.path.join(os.path.dirname(__file__), "..", "models", "enrolled_faces_cache.json"),
            os.path.join(os.path.dirname(__file__), "..", "snapshots", "db_embeddings.json")
        ]
        for cp in candidate_paths:
            if os.path.exists(cp):
                try:
                    with open(cp, "r") as fp:
                        raw_data = json.load(fp)
                    loaded = 0
                    existing_ids = {w["employee_id"] for w in self.enrolled_workers}
                    for item in raw_data:
                        emp_id = str(item.get("employee_id") or item.get("employeeId") or "")
                        name = (item.get("name") or item.get("employeeName") or "Employee").strip()
                        raw_emb = item.get("embedding")
                        if isinstance(raw_emb, str):
                            raw_emb = json.loads(raw_emb)
                        if raw_emb and len(raw_emb) == 512 and emp_id not in existing_ids:
                            vec = np.array(raw_emb, dtype=np.float32)
                            norm = np.linalg.norm(vec)
                            if norm > 0:
                                vec = vec / norm
                            self.enrolled_workers.append({
                                "employee_id": emp_id,
                                "name": name,
                                "designation": item.get("designation"),
                                "department": item.get("department"),
                                "embedding_np": vec
                            })
                            existing_ids.add(emp_id)
                            loaded += 1
                    if loaded > 0:
                        logger.info(f"Biometric registry: Auto-loaded {loaded} registered employee face embeddings from local persistent cache.")
                        return loaded
                except Exception as e:
                    logger.warning(f"Failed loading face embeddings from cache {cp}: {e}")
        return 0

    def sync_from_backend(self, token: Optional[str] = None) -> int:
        """
        Fetches all registered worker embeddings from Fastify backend (GET /api/face/embeddings).
        Falls back to persistent cache if backend is temporarily offline.
        """
        url = f"{settings.BACKEND_URL.rstrip('/')}/face/embeddings"
        auth_token = token or "dev-admin-token"
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {auth_token}"
        }

        try:
            res = requests.get(url, headers=headers, timeout=8)
            if res.status_code == 200:
                data = res.json()
                items = data.get("data", [])
                if isinstance(items, dict) and "items" in items:
                    items = items["items"]
                elif not isinstance(items, list):
                    items = []

                # Format into memory store
                parsed = []
                for item in items:
                    raw_emb = item.get("embedding")
                    if isinstance(raw_emb, str):
                        try:
                            raw_emb = json.loads(raw_emb)
                        except Exception:
                            raw_emb = [float(x.strip()) for x in raw_emb.strip("[]").split(",") if x.strip()]

                    if raw_emb and len(raw_emb) == 512:
                        vec = np.array(raw_emb, dtype=np.float32)
                        norm = np.linalg.norm(vec)
                        if norm > 0:
                            vec = vec / norm
                        parsed.append({
                            "employee_id": str(item.get("employeeId", "")),
                            "name": (item.get("employeeName") or item.get("name") or "Employee").strip(),
                            "designation": item.get("designation"),
                            "department": item.get("departmentName"),
                            "embedding_np": vec
                        })

                if parsed:
                    existing_map = {w["employee_id"]: w for w in self.enrolled_workers}
                    for p in parsed:
                        existing_map[p["employee_id"]] = p
                    self.enrolled_workers = list(existing_map.values())
                    self.last_sync_time = time.time()
                    self._save_cache()
                    logger.info(f"Synchronized {len(self.enrolled_workers)} enrolled biometric face embeddings from backend.")
                else:
                    self.last_sync_time = time.time()
                return len(self.enrolled_workers)
            else:
                if not self.enrolled_workers:
                    self.load_from_cache()
                return len(self.enrolled_workers)
        except Exception as e:
            if not self.enrolled_workers:
                self.load_from_cache()
            logger.info(f"Backend sync deferred ({e}); active enrolled workers in memory: {len(self.enrolled_workers)}")
            return len(self.enrolled_workers)

    def add_worker(self, employee_id: str, name: str, embedding: List[float]):
        """Directly insert or update an enrolled worker in-memory without waiting for next full sync."""
        if not embedding or len(embedding) != 512:
            return
        vec = np.array(embedding, dtype=np.float32)
        norm = np.linalg.norm(vec)
        if norm > 0:
            vec = vec / norm

        # Remove existing if present
        self.enrolled_workers = [w for w in self.enrolled_workers if w["employee_id"] != str(employee_id)]
        self.enrolled_workers.append({
            "employee_id": str(employee_id),
            "name": name,
            "embedding_np": vec
        })
        self.last_sync_time = time.time()
        logger.info(f"Biometric registry: Loaded employee '{name}' ({employee_id}) directly into memory. Total: {len(self.enrolled_workers)}")

    def match_vector(self, query_embedding: List[float]) -> Optional[Dict[str, Any]]:
        """
        Finds the highest matching employee vector using cosine similarity.
        """
        now = time.time()
        # If registry is empty or stale (>60s), attempt a background refresh
        if (not self.enrolled_workers and now - self.last_sync_time > 10) or (now - self.last_sync_time > 60):
            try:
                self.sync_from_backend()
            except Exception:
                pass

        if not self.enrolled_workers:
            return None

        q_vec = np.array(query_embedding, dtype=np.float32)
        q_norm = np.linalg.norm(q_vec)
        if q_norm == 0:
            return None
        q_vec = q_vec / q_norm

        best_match = None
        best_score = -1.0

        for worker in self.enrolled_workers:
            db_vec = worker["embedding_np"]
            sim = float(np.dot(q_vec, db_vec))
            if sim > best_score:
                best_score = sim
                best_match = worker

        if best_match:
            logger.info(f"Biometric similarity with '{best_match['name']}': {best_score:.3f} (threshold: {self.match_threshold})")
            if best_score >= self.match_threshold:
                return {
                    "employee_id": best_match["employee_id"],
                    "name": best_match["name"],
                    "similarity": round(best_score, 4),
                    "is_registered": True
                }

        return None

    def identify_crop(self, face_bgr: np.ndarray) -> Optional[Dict[str, Any]]:
        """
        Extracts ArcFace vector from person's head crop and returns matching employee if found.
        Guaranteed non-crashing: returns None if face model is unavailable or face not found.
        """
        try:
            if face_bgr is not None and face_bgr.size > 0:
                emb_result = face_engine.extract_embedding(face_bgr)
                if emb_result and emb_result.get("face_detected") and emb_result.get("embedding"):
                    return self.match_vector(emb_result["embedding"])
        except Exception as e:
            logger.debug(f"Biometric identification bypassed for crop: {e}")
        return None

# Global singleton employee registry with standard 0.40 ArcFace threshold (prevents false matches while recognizing webcam/angled faces)
biometric_registry = EmployeeBiometricRegistry(match_threshold=0.40)
