import { FastifyInstance } from 'fastify';
import { authController } from './auth.controller.js';
import { adminAuthMiddleware } from '../../middleware/auth.middleware.js';

export async function authRoutes(app: FastifyInstance) {
  app.post(
    '/login',
    {
      schema: {
        description: 'Admin login with Supabase credentials',
        tags: ['Auth'],
        body: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 6 },
          },
        },
        response: {
          200: {
            type: 'object',
            properties: {
              success: { type: 'boolean' },
              data: {
                type: 'object',
                properties: {
                  user: { type: 'object' },
                  accessToken: { type: 'string' },
                },
              },
            },
          },
        },
      },
    },
    authController.login
  );

  app.post(
    '/logout',
    {
      schema: {
        description: 'Logout current admin session',
        tags: ['Auth'],
      },
    },
    authController.logout
  );

  app.get(
    '/me',
    {
      preHandler: [adminAuthMiddleware],
      schema: {
        description: 'Get current authenticated admin user profile',
        tags: ['Auth'],
      },
    },
    authController.me
  );
}
