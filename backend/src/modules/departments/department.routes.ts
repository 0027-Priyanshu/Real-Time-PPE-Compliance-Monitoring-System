import { FastifyInstance } from 'fastify';
import { departmentController } from './department.controller.js';
import { adminAuthMiddleware } from '../../middleware/auth.middleware.js';

export async function departmentRoutes(app: FastifyInstance) {
  app.addHook('preHandler', adminAuthMiddleware);

  app.get(
    '/',
    {
      schema: {
        description: 'Get all departments',
        tags: ['Departments'],
        querystring: {
          type: 'object',
          properties: {
            search: { type: 'string' },
          },
        },
      },
    },
    departmentController.getAll
  );

  app.get(
    '/:id',
    {
      schema: {
        description: 'Get department by UUID',
        tags: ['Departments'],
      },
    },
    departmentController.getById
  );

  app.post(
    '/',
    {
      schema: {
        description: 'Create a new department',
        tags: ['Departments'],
      },
    },
    departmentController.create
  );

  app.patch(
    '/:id',
    {
      schema: {
        description: 'Update department details',
        tags: ['Departments'],
      },
    },
    departmentController.update
  );

  app.delete(
    '/:id',
    {
      schema: {
        description: 'Delete department by ID',
        tags: ['Departments'],
      },
    },
    departmentController.delete
  );
}
