import os
# Prevent OpenMP and threading deadlocks between PyTorch, ONNX Runtime, and OpenCV on macOS
os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"
os.environ["OMP_NUM_THREADS"] = "1"
os.environ["OPENBLAS_NUM_THREADS"] = "1"
os.environ["MKL_NUM_THREADS"] = "1"
os.environ["VECLIB_MAXIMUM_THREADS"] = "1"
os.environ["NUMEXPR_NUM_THREADS"] = "1"
os.environ["OPENCV_VIDEOIO_PRIORITY_MSMF"] = "0"
os.environ["YOLO_VERBOSE"] = "False"
os.environ["ULTRALYTICS_AUTOINSTALL"] = "0"

print("[SafeGuard AI] Starting AI Worker server...", flush=True)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes.face_routes import router as face_router
from routes.stream_routes import router as stream_router
from services.stream_manager import stream_manager
from utils.logger import logger
from config import settings

app = FastAPI(
    title="SafeGuard AI - PPE Compliance & Biometric Worker Service",
    description="Microservice for InsightFace ArcFace Biometrics & YOLOv8 PPE Compliance",
    version="1.0.0"
)

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(face_router)
app.include_router(stream_router)

@app.get("/health", tags=["System"])
def health_check():
    return {
        "status": "healthy",
        "service": "safeguard-ai-worker",
        "face_model": settings.FACE_MODEL_NAME,
        "active_streams": len(stream_manager.active_processors),
        "gpu_enabled": settings.USE_GPU
    }

@app.on_event("startup")
async def on_startup():
    logger.info("=" * 60)
    logger.info("SafeGuard AI Worker is initializing...")
    logger.info(f"Host: {settings.AI_WORKER_HOST}:{settings.AI_WORKER_PORT}")
    logger.info(f"Biometric Model: {settings.FACE_MODEL_NAME}")
    logger.info("PPE Vision Engine & ByteTrack: Ready")
    logger.info("=" * 60)

    # Pre-warm AI engines with progress logging
    try:
        from core.face_recognizer import face_engine
        face_engine._ensure_app()
    except Exception as e:
        logger.warning(f"Note: Face engine deferred initialization: {e}")

    try:
        from core.ppe_detector import ppe_detector
        ppe_detector._ensure_model()
    except Exception as e:
        logger.warning(f"Note: PPE detector deferred initialization: {e}")

    try:
        from core.employee_registry import biometric_registry
        enrolled_count = biometric_registry.sync_from_backend()
        logger.info(f"Loaded {enrolled_count} registered employee biometric vectors from backend.")
    except Exception as e:
        logger.warning(f"Note: Biometric registry sync deferred: {e}")

    print(f"\n[SafeGuard AI] ✓ All models ready! Serving on http://{settings.AI_WORKER_HOST}:{settings.AI_WORKER_PORT} (Press Ctrl+C to quit)\n", flush=True)

@app.on_event("shutdown")
async def on_shutdown():
    logger.info("SafeGuard AI Worker is shutting down gracefully...")
    stream_manager.stop_all()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        app,
        host=settings.AI_WORKER_HOST,
        port=settings.AI_WORKER_PORT
    )
