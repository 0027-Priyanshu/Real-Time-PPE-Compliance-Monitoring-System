# 🛡️ PPE Compliance Monitoring System - Backend

Production-ready backend for the AI-powered PPE (Personal Protective Equipment) Compliance Monitoring System. Built with **Node.js**, **TypeScript**, **Fastify**, and **Drizzle ORM**, integrated with **Supabase PostgreSQL** (`pgvector` & Supabase Storage) and architected for seamless future integration with a **Python AI Worker** (OpenCV, YOLO, InsightFace/ArcFace, RTSP).

---

## 🏗️ Architecture Overview

```
                      VERCEL
                   React Frontend
                         |
                         | HTTPS / REST API
                         |
                         v
                     RENDER
                 Node.js Backend
                 TypeScript
                    Fastify
                         |
                    Drizzle ORM
                         |
                         v
                      SUPABASE
                         |
           +-------------+-------------+
           |             |             |
      PostgreSQL      pgvector      Storage
           |
           |
           v
     Python AI Worker (Future)
           |
     +-----+---------+---------+
     |       |       |         |
   OpenCV   YOLO  InsightFace RTSP
                         |
                         v
                       CCTV
```

---

## 🧰 Tech Stack

- **Framework**: Fastify 5 (High throughput, low overhead)
- **Language**: TypeScript (Strict mode enabled)
- **Database & ORM**: PostgreSQL via Drizzle ORM
- **Authentication**: Supabase Auth (Single Admin Role)
- **Storage**: Supabase Storage (Employee face images, violation evidence snapshots)
- **Vector Search**: PostgreSQL `pgvector` (512-dimension face biometric embeddings)
- **Validation**: Zod (Input schema validation for all endpoints)
- **Documentation**: OpenAPI 3.0 / Swagger UI
- **Logging**: Pino structured logger with redaction of sensitive credentials

---

## 📁 Directory Structure

```
backend/
├── src/
│   ├── app.ts                        # Fastify application factory & middleware registration
│   ├── server.ts                     # Application entry point & graceful shutdown
│   ├── config/
│   │   ├── env.ts                    # Zod validated environment variables
│   │   └── constants.ts              # System-wide enums (Status, Risk Levels, Roles)
│   ├── db/
│   │   ├── index.ts                  # Drizzle ORM client & pg connection pool
│   │   ├── relations.ts              # Database table relations
│   │   └── schema/                   # Drizzle schema definitions matching Supabase
│   │       ├── departments.ts
│   │       ├── zones.ts
│   │       ├── ppe-items.ts
│   │       ├── zone-ppe-requirements.ts
│   │       ├── employees.ts
│   │       ├── face-embeddings.ts    # pgvector custom embedding definition
│   │       ├── cameras.ts
│   │       ├── sessions.ts
│   │       ├── detections.ts
│   │       ├── violations.ts
│   │       ├── notifications.ts
│   │       └── index.ts
│   ├── modules/
│   │   ├── auth/                     # Admin login, logout, profile
│   │   ├── departments/              # Department CRUD
│   │   ├── zones/                    # Plant zone CRUD & PPE mappings
│   │   ├── ppe/                      # PPE Master items & Zone requirements
│   │   ├── employees/                # Employee CRUD, search, photo uploads
│   │   ├── face-enrollment/          # Biometric face enrollment & vector dispatch
│   │   ├── cameras/                  # Camera fleet CRUD (RTSP credentials masked)
│   │   ├── sessions/                 # Monitoring session start/stop lifecycle
│   │   ├── detections/               # AI vision detection event ingestion
│   │   ├── violations/               # Safety non-compliance incidents & resolution
│   │   ├── notifications/            # System alert stream & notification state
│   │   ├── dashboard/                # Analytics KPIs, trends, compliance breakdown
│   │   └── reports/                  # Safety audit reports & PDF/Excel exports
│   ├── integrations/
│   │   ├── supabase/
│   │   │   ├── supabase-client.ts    # Supabase JS client
│   │   │   └── storage.service.ts    # Supabase Storage helper
│   │   └── ai/
│   │       └── ai-client.ts          # Python AI worker contract & dispatcher
│   ├── middleware/
│   │   ├── auth.middleware.ts        # Admin JWT verification
│   │   ├── error.middleware.ts       # Centralized error handler
│   │   └── request-id.middleware.ts  # Request tracing
│   ├── utils/
│   │   ├── errors.ts                 # Custom AppError classes
│   │   ├── logger.ts                 # Pino structured logger
│   │   ├── pagination.ts             # Reusable pagination helper
│   │   └── response.ts               # Standard API response envelopes
│   └── types/
│       └── common.ts
├── drizzle.config.ts
├── package.json
├── tsconfig.json
├── .env.example
└── README.md
```

---

## ⚙️ Environment Variables

Create a `.env` file in the `backend/` directory based on `.env.example`:

```env
# Application
NODE_ENV=development
PORT=5000
HOST=0.0.0.0
LOG_LEVEL=info

# Supabase Database Connection
DATABASE_URL=postgresql://postgres:[YOUR-PASSWORD]@db.[YOUR-PROJECT-REF].supabase.co:5432/postgres
DB_POOL_MAX=10
DB_IDLE_TIMEOUT_MS=30000

# Supabase Storage & Auth
SUPABASE_URL=https://[YOUR-PROJECT-REF].supabase.co
SUPABASE_ANON_KEY=eyJhbGciOi...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...
SUPABASE_STORAGE_BUCKET=ppe-compliance

# Security & CORS
CORS_ORIGIN=http://localhost:5173,https://your-frontend.vercel.app
JWT_SECRET=your-super-secret-jwt-key

# AI Worker Microservice
AI_SERVICE_URL=http://localhost:8000
AI_SERVICE_API_KEY=ai-worker-secret-token
```

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Run Database Migrations / Schema Sync
```bash
# Push schema directly to Supabase PostgreSQL (non-destructive)
npm run db:push

# Or launch Drizzle Studio GUI:
npm run db:studio
```

### 3. Run Development Server
```bash
npm run dev
```

The server will start at `http://localhost:5000`.

---

## 📖 API Documentation

Interactive Swagger OpenAPI 3.0 documentation is available at:

👉 **`http://localhost:5000/documentation`**

---

## 🔒 Security Best Practices

- **RTSP Credential Masking**: Camera endpoints automatically sanitize and mask passwords in RTSP URLs (`rtsp://user:******@host:port`).
- **Data Protection**: Supabase service role keys and database URLs are strictly server-side and never exposed to the frontend.
- **Log Redaction**: Pino automatically redacts authorization headers, passwords, and tokens from console output.

---

## ☁️ Deployment (Render)

1. Connect your repository to **Render**.
2. Create a new **Web Service**.
3. Set **Root Directory** to `backend`.
4. Set **Build Command** to: `npm install && npm run build`
5. Set **Start Command** to: `npm start`
6. Add your Supabase environment variables (`DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CORS_ORIGIN`).
