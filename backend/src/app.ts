import fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import multipart from '@fastify/multipart';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';
import { errorHandler } from './middleware/error.middleware.js';
import { requestIdMiddleware } from './middleware/request-id.middleware.js';

// Route modules
import { authRoutes } from './modules/auth/auth.routes.js';
import { departmentRoutes } from './modules/departments/department.routes.js';
import { zoneRoutes } from './modules/zones/zone.routes.js';
import { ppeRoutes } from './modules/ppe/ppe.routes.js';
import { employeeRoutes } from './modules/employees/employee.routes.js';
import { faceRoutes } from './modules/face-enrollment/face.routes.js';
import { cameraRoutes } from './modules/cameras/camera.routes.js';
import { sessionRoutes } from './modules/sessions/session.routes.js';
import { detectionRoutes } from './modules/detections/detection.routes.js';
import { violationRoutes } from './modules/violations/violation.routes.js';
import { notificationRoutes } from './modules/notifications/notification.routes.js';
import { dashboardRoutes } from './modules/dashboard/dashboard.routes.js';
import { reportRoutes } from './modules/reports/report.routes.js';
import { pool } from './db/index.js';

export function buildApp() {
  const app = fastify({
    loggerInstance: logger as any,
  });

  // Request ID tracing
  app.addHook('onRequest', requestIdMiddleware);

  // Security Plugins
  const allowedOrigins = env.CORS_ORIGIN.split(',').map((o) => o.trim().replace(/\/$/, ''));
  app.register(cors, {
    origin: (origin, cb) => {
      if (
        !origin ||
        env.NODE_ENV === 'development' ||
        env.CORS_ORIGIN === '*' ||
        allowedOrigins.includes('*') ||
        allowedOrigins.includes(origin) ||
        origin.endsWith('.vercel.app')
      ) {
        cb(null, true);
        return;
      }
      // Return false without throwing an unhandled exception
      cb(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Origin', 'X-Requested-With'],
    exposedHeaders: ['Content-Range', 'X-Content-Range'],
  });

  app.register(helmet, {
    contentSecurityPolicy: false, // Ensures browser does not block Swagger UI
  });

  app.register(multipart, {
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB
    },
  });

  // Handle empty JSON bodies gracefully on DELETE, GET, etc.
  app.addContentTypeParser('application/json', { parseAs: 'string' }, (_req, body: string, done) => {
    if (!body || body.trim() === '') {
      done(null, {});
      return;
    }
    try {
      const json = JSON.parse(body);
      done(null, json);
    } catch (err: any) {
      done(err, undefined);
    }
  });

  // OpenAPI / Swagger Documentation
  app.register(swagger, {
    openapi: {
      info: {
        title: 'PPE Compliance Monitoring System API',
        description:
          'Production-ready backend for real-time safety compliance monitoring, AI face recognition & YOLO PPE vision detection',
        version: '1.0.0',
      },
      servers: [
        {
          url: `http://localhost:${env.PORT}`,
          description: 'Development Server',
        },
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
        },
      },
      security: [{ bearerAuth: [] }],
    },
  });

  app.register(swaggerUi, {
    routePrefix: '/documentation',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: true,
    },
    staticCSP: false,
  });

  // Centralized Error Handling
  app.setErrorHandler(errorHandler);

  // Root landing redirect to /documentation
  app.get('/', async (_request, reply) => {
    return reply.redirect('/documentation');
  });

  app.get('/docs', async (_request, reply) => {
    return reply.redirect('/documentation');
  });

  // Health check endpoints
  app.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));

  app.get('/health/database', async (_request, reply) => {
    try {
      const client = await pool.connect();
      const res = await client.query('SELECT 1 as connected');
      client.release();
      return { status: 'ok', database: 'connected', result: res.rows[0] };
    } catch (err: any) {
      reply.status(503);
      return { status: 'error', database: 'disconnected', message: err.message };
    }
  });

  // REST API Module Registrations
  app.register(
    async (api) => {
      api.register(authRoutes, { prefix: '/auth' });
      api.register(departmentRoutes, { prefix: '/departments' });
      api.register(zoneRoutes, { prefix: '/zones' });
      api.register(ppeRoutes, { prefix: '/ppe' });
      api.register(ppeRoutes, { prefix: '/ppe-items' });
      api.register(employeeRoutes, { prefix: '/employees' });
      api.register(faceRoutes, { prefix: '/face' });
      api.register(cameraRoutes, { prefix: '/cameras' });
      api.register(sessionRoutes, { prefix: '/sessions' });
      api.register(detectionRoutes, { prefix: '/detections' });
      api.register(violationRoutes, { prefix: '/violations' });
      api.register(notificationRoutes, { prefix: '/notifications' });
      api.register(dashboardRoutes, { prefix: '/dashboard' });
      api.register(reportRoutes, { prefix: '/reports' });
    },
    { prefix: '/api' }
  );

  return app;
}
