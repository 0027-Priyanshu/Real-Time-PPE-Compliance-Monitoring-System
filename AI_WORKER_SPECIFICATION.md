# 🤖 SafeGuard AI: Python AI Worker Module Specification

> **System Designation**: Industrial Real-Time PPE Compliance & Biometric Worker Recognition Service  
> **Target Framework**: Python 3.10+ • FastAPI • YOLOv8/v11 • InsightFace (ArcFace) • ByteTrack • OpenCV • pgvector

---

## 📑 Table of Contents
1. [Architecture Overview](#1-architecture-overview)
2. [Project Directory Layout](#2-project-directory-layout)
3. [Hardware & Environment Requirements](#3-hardware--environment-requirements)
4. [Python Dependencies (`requirements.txt`)](#4-python-dependencies-requirementstxt)
5. [REST API Contracts & Endpoints](#5-rest-api-contracts--endpoints)
6. [Core Vision & AI Modules Technical Specification](#6-core-vision--ai-modules-technical-specification)
   - [A. Biometric Face Embedding Engine (InsightFace / ArcFace)](#a-biometric-face-embedding-engine)
   - [B. YOLOv8 PPE Vision & Detection Pipeline](#b-yolov8-ppe-vision--detection-pipeline)
   - [C. Multi-Object Tracking (ByteTrack)](#c-multi-object-tracking-bytetrack)
   - [D. Zone Rule Engine & Violation Logic](#d-zone-rule-engine--violation-logic)
   - [E. RTSP Multi-Camera Stream Manager](#e-rtsp-multi-camera-stream-manager)
   - [F. Supabase Storage & Backend API Dispatcher](#f-supabase-storage--backend-api-dispatcher)
7. [Step-by-Step Installation & Running Guide](#7-step-by-step-installation--running-guide)
8. [Edge / Cloud Deployment (Docker & Systemd)](#8-edge--cloud-deployment-docker--systemd)

---

## 1. Architecture Overview

```
                      🏢 CCTV Cameras / RTSP Feeds
                                  │
                                  ▼
             ┌──────────────────────────────────────────┐
             │      Python AI Worker (FastAPI: 8000)    │
             │                                          │
             │  1. Video Stream Ingestion (PyAV / OpenCV)│
             │  2. YOLOv8 PPE Vision Detection          │
             │  3. Multi-Object Tracking (ByteTrack)    │
             │  4. ArcFace Facial Vector Matching       │
             │  5. Zone Rule Validation Engine          │
             └────────────────────┬─────────────────────┘
                                  │
                  ┌───────────────┴───────────────┐
                  ▼                               ▼
       📸 Evidence Upload (JPEG)       🚨 REST Webhook Call
                  │                               │
                  ▼                               ▼
   ☁️ Supabase Storage Bucket         ⚡ Fastify Backend (Node.js)
     (`violation-snapshots`)            (`POST /api/violations`)
                                                  │
                                                  ▼
                                       📊 Live Admin Dashboard
                                       📱 WhatsApp / SMS Alerts
```

---

## 2. Project Directory Layout

```
ai-worker/
├── config.py                      # Environment configuration (URLs, API keys, thresholds)
├── Dockerfile                     # Multi-stage CUDA / CPU Docker image
├── main.py                        # FastAPI application entrypoint
├── requirements.txt               # Locked Python package dependencies
│
├── core/
│   ├── __init__.py
│   ├── face_recognizer.py         # InsightFace / ArcFace 512-d vector extraction & cosine search
│   ├── ppe_detector.py            # YOLOv8 PPE detector with spatial overlap IoU
│   ├── tracker.py                 # ByteTrack multi-object tracking manager
│   ├── rule_engine.py             # Compulsory PPE checker & anti-spam deduplication
│   └── rtsp_stream.py             # Threaded video capture loop with auto-reconnect
│
├── models/
│   ├── ppe_yolov8m.pt             # Pretrained/Fine-tuned PPE weights (Hardhat, Vest, etc.)
│   └── insightface/               # Buffalo_l / RetinaFace + ArcFace models
│
├── routes/
│   ├── __init__.py
│   ├── face_routes.py             # /api/v1/face/embed (Biometric enrollment)
│   └── stream_routes.py           # /api/v1/stream/start & /api/v1/stream/stop
│
├── services/
│   ├── __init__.py
│   ├── backend_client.py          # HTTP client for Fastify REST endpoints
│   ├── stream_manager.py          # Registry of active camera capture threads
│   └── supabase_uploader.py       # Asynchronous upload to Supabase Storage
│
└── utils/
    ├── __init__.py
    ├── logger.py                  # Structured loguru / logging formatter
    └── visualizer.py              # Bounding box drawing, labels & confidence overlays
```

---

## 3. Hardware & Environment Requirements

| Specification | Minimum (CPU Testing) | Recommended (Production Edge / Cloud) |
| :--- | :--- | :--- |
| **OS** | Ubuntu 22.04 LTS / Windows 11 | Ubuntu 22.04 LTS (NVIDIA Docker) |
| **Python** | Python 3.10 or 3.11 | Python 3.10 |
| **GPU Acceleration** | Intel / AMD CPU (ONNX Runtime) | NVIDIA GPU (RTX 3060+, T4, A10G, Jetson Orin) |
| **CUDA / cuDNN** | N/A | CUDA 12.1+ & cuDNN 8.9+ |
| **RAM** | 8 GB | 16 GB - 32 GB |
| **Streams** | 1 Stream @ 5 FPS | 4 - 8 Concurrent 1080p Streams @ 20-30 FPS |

---

## 4. Python Dependencies (`requirements.txt`)

```txt
# FastAPI Web Framework & Server
fastapi>=0.110.0
uvicorn[standard]>=0.28.0
pydantic>=2.6.0
pydantic-settings>=2.2.0

# Deep Learning & Computer Vision
torch>=2.2.0
torchvision>=0.17.0
ultralytics>=8.2.0              # YOLOv8 / YOLOv11 for PPE vision
opencv-python-headless>=4.9.0
numpy>=1.26.0
pillow>=10.2.0

# Biometrics & Facial Recognition
insightface>=0.7.3              # ArcFace + RetinaFace
onnxruntime-gpu>=1.17.0         # Fast GPU inference (or onnxruntime for CPU)

# Networking & Cloud Storage
aiohttp>=3.9.0
requests>=2.31.0
supabase>=2.3.0
python-dotenv>=1.0.1
loguru>=0.7.2
```

---

## 5. REST API Contracts & Endpoints

### 1. Health Check
* **Route**: `GET /health`
* **Response**:
```json
{
  "status": "healthy",
  "gpu_available": true,
  "cuda_device": "NVIDIA GeForce RTX 4090",
  "active_streams": 2
}
```

---

### 2. Facial Biometric Embedding Extraction
* **Route**: `POST /api/v1/face/embed`
* **Purpose**: Called by backend during Employee Registration to compute the 512-d vector.
* **Request Payload**:
```json
{
  "employee_id": "9093efd1-5ce1-4131-bcbf-2fe5cce8a262",
  "image_url": "https://your-project.supabase.co/storage/v1/object/public/employee-photos/emp-101.jpg"
}
```
* **Response Payload**:
```json
{
  "success": true,
  "face_detected": true,
  "confidence": 0.984,
  "embedding": [-0.0451, 0.0823, ..., 0.0192],
  "message": "512-d facial embedding generated successfully"
}
```

---

### 3. Start Camera Video Monitoring Stream
* **Route**: `POST /api/v1/stream/start`
* **Purpose**: Spawns an async worker thread to capture RTSP frames and run the AI detection loop.
* **Request Payload**:
```json
{
  "session_id": "550e8400-e29b-41d4-a716-446655440000",
  "camera_id": "c1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
  "rtsp_url": "rtsp://admin:pass@192.168.1.100:554/h264Preview_01_main",
  "zone_id": "z1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
  "required_ppe": ["Hardhat", "High-Vis Vest", "Safety Boots"],
  "frame_interval_seconds": 1.0
}
```
* **Response Payload**:
```json
{
  "success": true,
  "message": "Stream capture thread initialized for camera c1a2b3c4",
  "session_id": "550e8400-e29b-41d4-a716-446655440000"
}
```

---

### 4. Stop Camera Video Monitoring Stream
* **Route**: `POST /api/v1/stream/stop`
* **Request Payload**:
```json
{
  "session_id": "550e8400-e29b-41d4-a716-446655440000"
}
```
* **Response Payload**:
```json
{
  "success": true,
  "message": "Stream capture thread gracefully terminated"
}
```

---

## 6. Core Vision & AI Modules Technical Specification

### A. Biometric Face Embedding Engine (`core/face_recognizer.py`)
1. Uses **InsightFace `buffalo_l`** with **ArcFace ResNet-50** backbone.
2. Ingests RGB frame, applies landmark detection (5 points: eyes, nose, corners of mouth).
3. Warps and aligns the face to $112 \times 112$ pixels.
4. Generates a normalized $512$-dimensional vector $\vec{v}$ where $\|\vec{v}\|_2 = 1.0$.
5. Cosine similarity score between detected face $\vec{A}$ and enrolled worker $\vec{B}$:
   $$\text{Cosine Similarity} = \vec{A} \cdot \vec{B}$$
6. **Thresholds**:
   * $\ge 0.65$: Verified Employee (Matches ID & Name).
   * $< 0.65$: Tagged as `"Unregistered Personnel"`.

---

### B. YOLOv8 PPE Vision & Detection Pipeline (`core/ppe_detector.py`)
1. Model: **YOLOv8x-PPE** (or custom fine-tuned YOLOv8m on Roboflow PPE dataset).
2. **Detection Classes**:
   * `0`: Person
   * `1`: Hardhat (Helmet)
   * `2`: High-Vis Vest
   * `3`: Safety Goggles
   * `4`: Protective Gloves
   * `5`: Steel-Toe Boots
   * `6`: Mask
3. **Spatial Association Logic (Bounding Box Overlap)**:
   * A person bounding box $B_{\text{person}} = [x_1, y_1, x_2, y_2]$ is divided into anatomical zones:
     * **Head Region**: Upper $25\%$ of $B_{\text{person}}$ &rarr; Checks for `Hardhat` / `Goggles`.
     * **Torso Region**: Middle $25\% - 65\%$ of $B_{\text{person}}$ &rarr; Checks for `High-Vis Vest`.
     * **Foot Region**: Bottom $15\%$ of $B_{\text{person}}$ &rarr; Checks for `Boots`.
   * Calculates **Intersection over Box (IoB)**:
     $$\text{IoB} = \frac{\text{Area}(B_{\text{gear}} \cap B_{\text{region}})}{\text{Area}(B_{\text{gear}})} \ge 0.50$$

---

### C. Multi-Object Tracking (`core/tracker.py`)
* Uses **ByteTrack** to assign persistent tracking IDs (`track_id: 1, 2, 3...`) to people across consecutive frames.
* Prevents flickering, maintains identity continuity when a worker temporarily turns away from the camera.

---

### D. Zone Rule Engine & Violation Logic (`core/rule_engine.py`)
1. Ingests active `required_ppe` for the camera's `zone_id`.
2. Evaluates detected items on each tracked person against the mandatory checklist.
3. **Missing Gear Rule**:
   $$\text{Missing PPE} = \text{Required PPE} \setminus \text{Detected PPE}$$
4. **Anti-Spam Deduplication Filter**:
   * Tracks time of last reported incident per `track_id` and `employee_id`.
   * Enforces a cooldown window (e.g., **15 seconds**) so a stationary non-compliant worker generates 1 violation rather than 30 violations every second.

---

### E. RTSP Multi-Camera Stream Manager (`core/rtsp_stream.py` & `services/stream_manager.py`)
1. Spawns dedicated background worker threads using `threading.Thread` or `asyncio`.
2. Uses OpenCV VideoCapture with hardware buffer tuning (`cv2.CAP_PROP_BUFFERSIZE = 1`).
3. Auto-reconnect watchdog: if an RTSP stream drops or packet loss occurs, automatically attempts reconnection with exponential backoff ($1\text{s}, 2\text{s}, 4\text{s}, 8\text{s}$).

---

### F. Supabase Storage & Backend API Dispatcher (`services/backend_client.py`)
When a violation is flagged:
1. Crops the scene frame and draws:
   * **Red Box**: Missing mandatory PPE.
   * **Green Box**: Compliant PPE items.
   * **Worker Tag**: Identified name or `"Unregistered"`.
2. Encodes annotated snapshot to JPEG buffer in-memory.
3. Uploads image to Supabase Storage bucket: `violation-snapshots/incident-YYYYMMDD-HHMMSS.jpg`.
4. Sends HTTP POST request to Fastify Backend:
```json
{
  "employee_id": "9093efd1-5ce1-4131-bcbf-2fe5cce8a262",
  "zone_id": "z1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
  "camera_id": "c1a2b3c4-d5e6-7f8a-9b0c-1d2e3f4a5b6c",
  "session_id": "550e8400-e29b-41d4-a716-446655440000",
  "missing_ppe": ["Hardhat", "High-Vis Vest"],
  "severity": "High",
  "status": "Open",
  "snapshot_url": "https://your-project.supabase.co/storage/v1/object/public/violation-snapshots/incident-101.jpg"
}
```

---

## 7. Step-by-Step Installation & Running Guide

### 1. Clone & Set Up Virtual Environment
```bash
# Navigate to project root
cd "PPE Compliance II"

# Create Python virtual environment
python -m venv ai-worker/venv

# Activate virtual environment
# Windows (PowerShell):
.\ai-worker\venv\Scripts\Activate.ps1
# Linux / macOS:
source ai-worker/venv/bin/activate

# Install dependencies
pip install --upgrade pip
pip install -r ai-worker/requirements.txt
```

### 2. Configure Environment Variables (`ai-worker/.env`)
```ini
AI_WORKER_PORT=8000
AI_WORKER_HOST=0.0.0.0
AI_SERVICE_API_KEY=your-secret-ai-token

# Fastify Backend Connection
BACKEND_URL=http://localhost:5000/api
# Or Production URL:
# BACKEND_URL=https://ppe-t5h4.onrender.com/api

# Supabase Storage Credentials
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...your_key
SUPABASE_VIOLATIONS_BUCKET=violation-snapshots

# Inference Thresholds
FACE_MATCH_THRESHOLD=0.65
PPE_CONFIDENCE_THRESHOLD=0.70
VIOLATION_COOLDOWN_SECONDS=15
```

### 3. Run AI Worker Locally
```bash
# Start FastAPI server with Uvicorn
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

---

## 8. Edge / Cloud Deployment (Docker & Systemd)

### Dockerfile (`ai-worker/Dockerfile`)
```dockerfile
FROM nvidia/cuda:12.1.1-runtime-ubuntu22.04

# Install system dependencies
RUN apt-get update && apt-get install -y \
    python3 \
    python3-pip \
    libgl1-mesa-glx \
    libglib2.0-0 \
    ffmpeg \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Python packages
COPY requirements.txt .
RUN pip3 install --no-cache-dir -r requirements.txt

# Copy application files
COPY . .

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### Build & Run Container with GPU Access
```bash
# Build image
docker build -t safeguard-ai-worker ./ai-worker

# Run container with NVIDIA GPU acceleration
docker run -d \
  --name safeguard-ai \
  --gpus all \
  --restart always \
  -p 8000:8000 \
  --env-file ./ai-worker/.env \
  safeguard-ai-worker
```

---

## 🏁 Summary Checklist

- [x] **Backend Integration**: Fastify [`AiClient`](file:///c:/Users/asus/PPE%20Compliance%20II/backend/src/integrations/ai/ai-client.ts) contract matched.
- [x] **Biometric Identity**: ArcFace 512-d vector matching for registered employees.
- [x] **Vision Detection**: Multi-class YOLOv8 PPE detection with anatomical region IoU.
- [x] **Storage & Webhook**: Automatic annotated JPEG uploads to Supabase and REST violation alerts.
