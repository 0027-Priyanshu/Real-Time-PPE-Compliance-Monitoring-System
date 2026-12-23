import { FastifyInstance } from 'fastify';
import { sessionController } from './session.controller.js';
import { adminAuthMiddleware } from '../../middleware/auth.middleware.js';

export async function sessionRoutes(app: FastifyInstance) {
  app.addHook('preHandler', adminAuthMiddleware);

  app.get(
    '/',
    {
      schema: {
        description: 'Get paginated monitoring sessions',
        tags: ['Monitoring Sessions'],
        querystring: {
          type: 'object',
          properties: {
            page: { type: 'integer', default: 1 },
            limit: { type: 'integer', default: 20 },
            camera_id: { type: 'string' },
            status: { type: 'string' },
          },
        },
      },
    },
    sessionController.getAll
  );

  app.get(
    '/:id',
    {
      schema: {
        description: 'Get monitoring session details by ID',
        tags: ['Monitoring Sessions'],
      },
    },
    sessionController.getById
  );

  app.post(
    '/start',
    {
      schema: {
        description: 'Start live AI vision monitoring session for a camera feed',
        tags: ['Monitoring Sessions'],
        body: {
          type: 'object',
          required: ['camera_id'],
          properties: {
            camera_id: { type: 'string', format: 'uuid' },
            mode: { type: 'string', enum: ['live', 'scheduled', 'manual'], default: 'live' },
            frame_interval_seconds: { type: 'integer', default: 1 },
          },
        },
      },
    },
    sessionController.start
  );

  app.post(
    '/:id/stop',
    {
      schema: {
        description: 'Stop an ongoing monitoring session',
        tags: ['Monitoring Sessions'],
      },
    },
    sessionController.stop
  );
}
