import { FastifyInstance } from 'fastify';
import { cameraController } from './camera.controller.js';
import { adminAuthMiddleware } from '../../middleware/auth.middleware.js';

export async function cameraRoutes(app: FastifyInstance) {
  app.addHook('preHandler', adminAuthMiddleware);

  app.get(
    '/',
    {
      schema: {
        description: 'Get list of registered cameras (RTSP credentials masked)',
        tags: ['Cameras'],
        querystring: {
          type: 'object',
          properties: {
            zone_id: { type: 'string' },
            status: { type: 'string' },
            search: { type: 'string' },
          },
        },
      },
    },
    cameraController.getAll
  );

  app.get(
    '/:id',
    {
      schema: {
        description: 'Get camera details by UUID',
        tags: ['Cameras'],
      },
    },
    cameraController.getById
  );

  app.post(
    '/',
    {
      schema: {
        description: 'Register a new IP / RTSP camera stream',
        tags: ['Cameras'],
      },
    },
    cameraController.create
  );

  app.patch(
    '/:id',
    {
      schema: {
        description: 'Update camera hardware configuration',
        tags: ['Cameras'],
      },
    },
    cameraController.update
  );

  app.delete(
    '/:id',
    {
      schema: {
        description: 'Delete camera stream configuration',
        tags: ['Cameras'],
      },
    },
    cameraController.delete
  );
}
