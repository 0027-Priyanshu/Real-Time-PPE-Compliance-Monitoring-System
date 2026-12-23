import { FastifyInstance } from 'fastify';
import { violationController } from './violation.controller.js';
import { adminAuthMiddleware } from '../../middleware/auth.middleware.js';

export async function violationRoutes(app: FastifyInstance) {
  app.addHook('preHandler', adminAuthMiddleware);

  app.get(
    '/',
    {
      schema: {
        description: 'Get paginated safety violations with filtering',
        tags: ['Violations'],
        querystring: {
          type: 'object',
          properties: {
            page: { type: 'integer', default: 1 },
            limit: { type: 'integer', default: 20 },
            employee_id: { type: 'string' },
            zone_id: { type: 'string' },
            severity: { type: 'string', enum: ['All', 'Low', 'Medium', 'High'] },
            status: { type: 'string', enum: ['All', 'Open', 'Pending', 'Resolved'] },
            start_date: { type: 'string' },
            end_date: { type: 'string' },
          },
        },
      },
    },
    violationController.getAll
  );

  app.get(
    '/:id',
    {
      schema: {
        description: 'Get violation details with snapshot evidence',
        tags: ['Violations'],
      },
    },
    violationController.getById
  );

  app.post(
    '/',
    {
      schema: {
        description: 'Record a new PPE safety non-compliance incident',
        tags: ['Violations'],
      },
    },
    violationController.create
  );

  app.patch(
    '/:id/status',
    {
      schema: {
        description: 'Update violation resolution status',
        tags: ['Violations'],
      },
    },
    violationController.updateStatus
  );

  app.delete(
    '/:id',
    {
      schema: {
        description: 'Delete violation record',
        tags: ['Violations'],
      },
    },
    violationController.delete
  );
}
