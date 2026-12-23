import { FastifyInstance } from 'fastify';
import { notificationController } from './notification.controller.js';
import { adminAuthMiddleware } from '../../middleware/auth.middleware.js';

export async function notificationRoutes(app: FastifyInstance) {
  app.addHook('preHandler', adminAuthMiddleware);

  app.get(
    '/',
    {
      schema: {
        description: 'Get paginated system alert and notification stream',
        tags: ['Notifications'],
        querystring: {
          type: 'object',
          properties: {
            page: { type: 'integer', default: 1 },
            limit: { type: 'integer', default: 20 },
            recipient_type: { type: 'string' },
            channel: { type: 'string' },
            status: { type: 'string' },
          },
        },
      },
    },
    notificationController.getAll
  );

  app.get(
    '/:id',
    {
      schema: {
        description: 'Get notification by ID',
        tags: ['Notifications'],
      },
    },
    notificationController.getById
  );

  app.post(
    '/',
    {
      schema: {
        description: 'Create new system notification event',
        tags: ['Notifications'],
      },
    },
    notificationController.create
  );

  app.patch(
    '/:id/status',
    {
      schema: {
        description: 'Update notification status (pending / sent / read)',
        tags: ['Notifications'],
      },
    },
    notificationController.updateStatus
  );
}
