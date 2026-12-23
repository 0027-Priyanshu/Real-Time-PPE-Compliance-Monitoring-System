import { FastifyInstance } from 'fastify';
import { ppeController } from './ppe.controller.js';
import { adminAuthMiddleware } from '../../middleware/auth.middleware.js';

export async function ppeRoutes(app: FastifyInstance) {
  app.addHook('preHandler', adminAuthMiddleware);

  app.get(
    '/',
    {
      schema: {
        description: 'Get all PPE master items',
        tags: ['PPE'],
        querystring: {
          type: 'object',
          properties: {
            search: { type: 'string' },
          },
        },
      },
    },
    ppeController.getAll
  );

  app.get(
    '/:id',
    {
      schema: {
        description: 'Get PPE item by UUID',
        tags: ['PPE'],
      },
    },
    ppeController.getById
  );

  app.post(
    '/',
    {
      schema: {
        description: 'Create a new PPE item category',
        tags: ['PPE'],
      },
    },
    ppeController.create
  );

  app.patch(
    '/:id',
    {
      schema: {
        description: 'Update PPE item name',
        tags: ['PPE'],
      },
    },
    ppeController.update
  );

  app.delete(
    '/:id',
    {
      schema: {
        description: 'Delete PPE item',
        tags: ['PPE'],
      },
    },
    ppeController.delete
  );

  // Zone PPE Requirements mapping endpoint
  app.put(
    '/zones/:id/requirements',
    {
      schema: {
        description: 'Configure mandatory PPE equipment required for a specific plant zone',
        tags: ['PPE', 'Zones'],
      },
    },
    ppeController.updateZonePpeRequirements
  );
}
