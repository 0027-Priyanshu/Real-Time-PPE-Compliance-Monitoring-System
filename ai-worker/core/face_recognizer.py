import os
import cv2
import numpy as np
import requests
from io import BytesIO
from PIL import Image
from utils.logger import logger
from config import settings

class FaceEmbeddingEngine:
    def __init__(self):
        self._app = None
        self._initialized = False

    def _ensure_app(self):
        if self._initialized:
            return
        providers = ['CPUExecutionProvider']
        if settings.USE_GPU:
            try:
                import onnxruntime as ort
                if 'CUDAExecutionProvider' in ort.get_available_providers():
                    providers = ['CUDAExecutionProvider', 'CPUExecutionProvider']
                    logger.info("GPU acceleration enabled (CUDAExecutionProvider found)")
            except Exception as e:
                logger.warning(f"Could not initialize GPU provider, falling back to CPU: {e}")

        try:
            print(f"[SafeGuard AI] -> Loading InsightFace '{settings.FACE_MODEL_NAME}' biometric models into memory...", flush=True)
            logger.info(f"Initializing InsightFace model pack: {settings.FACE_MODEL_NAME} with providers: {providers}")
            from insightface.app import FaceAnalysis

            # Check workspace models directory first, then fallback to ~/.insightface
            workspace_root = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
            home_root = os.path.expanduser("~/.insightface")
            models_root = workspace_root if os.path.isdir(os.path.join(workspace_root, "models", settings.FACE_MODEL_NAME)) else home_root

            self._app = FaceAnalysis(
                name=settings.FACE_MODEL_NAME,
                root=models_root,
                providers=providers,
                allowed_modules=['detection', 'recognition']
            )
            self._app.prepare(ctx_id=0, det_size=(320, 320))
            self._initialized = True
            print("[SafeGuard AI] ✓ InsightFace ArcFace biometric engine ready.", flush=True)
            logger.info("InsightFace ArcFace biometric engine successfully initialized.")
        except (Exception, AssertionError) as e:
            self._app = None
            self._initialized = True
            logger.warning(
                f"InsightFace biometric model '{settings.FACE_MODEL_NAME}' is not loaded ({e}). "
                "Worker biometric recognition will be bypassed, and PPE detection / bounding boxes will run normally."
            )

    @property
    def app(self):
        self._ensure_app()
        return self._app

    def load_image_from_url(self, url: str) -> np.ndarray:
        """Download image from Supabase Storage or public URL and convert to BGR OpenCV format."""
        logger.info(f"Downloading face image from: {url}")
        response = requests.get(url, timeout=15)
        response.raise_for_status()
        
        image = Image.open(BytesIO(response.content)).convert('RGB')
        return cv2.cvtColor(np.array(image), cv2.COLOR_RGB2BGR)

    def load_image_from_bytes(self, raw_bytes: bytes) -> np.ndarray:
        """Decode raw image bytes into BGR OpenCV format."""
        image = Image.open(BytesIO(raw_bytes)).convert('RGB')
        return cv2.cvtColor(np.array(image), cv2.COLOR_RGB2BGR)

    def extract_embedding(self, image_bgr: np.ndarray) -> dict:
        """
        Detects faces in the image and extracts the normalized 512-dimensional ArcFace vector.
        Guaranteed non-crashing if biometric engine is unavailable.
        """
        if self.app is None:
            return {
                "face_detected": False,
                "confidence": 0.0,
                "embedding": None,
                "message": "Biometric face recognition engine not available."
            }

        try:
            faces = self.app.get(image_bgr)
        except Exception as e:
            logger.warning(f"Error during face extraction: {e}")
            return {
                "face_detected": False,
                "confidence": 0.0,
                "embedding": None,
                "message": f"Face extraction error: {e}"
            }
        
        if not faces or len(faces) == 0:
            logger.warning("No face detected in the provided image")
            return {
                "face_detected": False,
                "confidence": 0.0,
                "embedding": None,
                "message": "No face detected in the provided image. Please provide a clear frontal portrait."
            }

        # Select the face most central to this person's bounding box crop
        img_h, img_w = image_bgr.shape[:2]
        cx, cy = img_w / 2.0, img_h / 2.0

        def face_centrality_and_size(f):
            fcx = (f.bbox[0] + f.bbox[2]) / 2.0
            fcy = (f.bbox[1] + f.bbox[3]) / 2.0
            dist_sq = ((fcx - cx) / max(1, img_w)) ** 2 + ((fcy - cy) / max(1, img_h)) ** 2
            area = (f.bbox[2] - f.bbox[0]) * (f.bbox[3] - f.bbox[1])
            return area / (1.0 + 5.0 * dist_sq)

        primary_face = max(faces, key=face_centrality_and_size)
        
        det_score = float(primary_face.det_score)
        if det_score < settings.FACE_DETECTION_CONFIDENCE:
            logger.warning(f"Detected face confidence {det_score:.3f} below threshold {settings.FACE_DETECTION_CONFIDENCE}")
            return {
                "face_detected": False,
                "confidence": det_score,
                "embedding": None,
                "message": f"Face detection confidence ({det_score:.2f}) is below threshold ({settings.FACE_DETECTION_CONFIDENCE})."
            }

        # primary_face.normed_embedding is 512-dim float32 vector with L2 norm = 1.0
        embedding_list = [float(x) for x in primary_face.normed_embedding]

        logger.info(f"Successfully generated 512-d embedding (confidence: {det_score:.3f})")
        return {
            "face_detected": True,
            "confidence": round(det_score, 4),
            "embedding": embedding_list,
            "message": "Face embedding generated successfully."
        }

    @staticmethod
    def compute_similarity(embedding1: list, embedding2: list) -> float:
        """Compute Cosine Similarity between two 512-dimensional vectors."""
        vec1 = np.array(embedding1, dtype=np.float32)
        vec2 = np.array(embedding2, dtype=np.float32)
        dot_product = np.dot(vec1, vec2)
        norm_product = np.linalg.norm(vec1) * np.linalg.norm(vec2)
        if norm_product == 0:
            return 0.0
        return float(dot_product / norm_product)

# Global singleton instance
face_engine = FaceEmbeddingEngine()
