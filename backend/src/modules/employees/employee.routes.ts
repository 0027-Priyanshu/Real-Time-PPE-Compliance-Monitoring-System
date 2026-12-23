import { FastifyInstance } from 'fastify';
import { employeeController } from './employee.controller.js';
import { adminAuthMiddleware } from '../../middleware/auth.middleware.js';

export async function employeeRoutes(app: FastifyInstance) {
  app.addHook('preHandler', adminAuthMiddleware);

  app.get(
    '/',
    {
      schema: {
        description: 'Get paginated employee directory with filters',
        tags: ['Employees'],
        querystring: {
          type: 'object',
          properties: {
            page: { type: 'integer', default: 1 },
            limit: { type: 'integer', default: 20 },
            search: { type: 'string' },
            department_id: { type: 'string' },
            zone_id: { type: 'string' },
            status: { type: 'string' },
          },
        },
      },
    },
    employeeController.getAll
  );

  app.get(
    '/:id',
    {
      schema: {
        description: 'Get detailed employee record by UUID',
        tags: ['Employees'],
      },
    },
    employeeController.getById
  );

  app.post(
    '/',
    {
      schema: {
        description: 'Register a new employee',
        tags: ['Employees'],
      },
    },
    employeeController.create
  );

  app.patch(
    '/:id',
    {
      schema: {
        description: 'Update employee details',
        tags: ['Employees'],
      },
    },
    employeeController.update
  );

  app.delete(
    '/:id',
    {
      schema: {
        description: 'Delete employee record',
        tags: ['Employees'],
      },
    },
    employeeController.delete
  );

  app.post(
    '/:id/photo',
    {
      schema: {
        description: 'Upload employee profile/face image to Supabase Storage',
        tags: ['Employees'],
      },
    },
    employeeController.uploadPhoto
  );
}
