import { FastifyInstance } from 'fastify';
import { zoneController } from './zone.controller.js';
import { adminAuthMiddleware } from '../../middleware/auth.middleware.js';

export async function zoneRoutes(app: FastifyInstance) {
  app.addHook('preHandler', adminAuthMiddleware);

  app.get(
    '/',
    {
      schema: {
        description: 'Get all facility zones',
        tags: ['Zones'],
        querystring: {
          type: 'object',
          properties: {
            department_id: { type: 'string' },
            search: { type: 'string' },
          },
        },
      },
    },
    zoneController.getAll
  );

  app.get(
    '/:id',
    {
      schema: {
        description: 'Get zone details with PPE requirements',
        tags: ['Zones'],
      },
    },
    zoneController.getById
  );

  app.get(
    '/:id/ppe',
    {
      schema: {
        description: 'Get mandatory PPE items for a specific zone',
        tags: ['Zones'],
      },
    },
    zoneController.getZonePpe
  );

  app.post(
    '/',
    {
      schema: {
        description: 'Create a new plant zone',
        tags: ['Zones'],
      },
    },
    zoneController.create
  );

  app.patch(
    '/:id',
    {
      schema: {
        description: 'Update zone details',
        tags: ['Zones'],
      },
    },
    zoneController.update
  );

  app.delete(
    '/:id',
    {
      schema: {
        description: 'Delete zone by ID',
        tags: ['Zones'],
      },
    },
    zoneController.delete
  );
}
