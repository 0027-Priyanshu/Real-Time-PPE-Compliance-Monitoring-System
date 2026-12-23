import { FastifyInstance } from 'fastify';
import { faceController } from './face.controller.js';
import { adminAuthMiddleware } from '../../middleware/auth.middleware.js';

export async function faceRoutes(app: FastifyInstance) {
  app.addHook('preHandler', adminAuthMiddleware);

  app.post(
    '/employees/:id/face',
    {
      schema: {
        description: 'Enroll face photo and trigger AI embedding extraction for worker',
        tags: ['Face Enrollment'],
      },
    },
    faceController.enrollFace
  );

  app.get(
    '/employees/:id/face/status',
    {
      schema: {
        description: 'Get biometric face enrollment status and vector availability',
        tags: ['Face Enrollment'],
      },
    },
    faceController.getStatus
  );

  app.get(
    '/embeddings',
    {
      schema: {
        description: 'Retrieve all registered worker 512-d embeddings for AI stream matcher',
        tags: ['Face Enrollment'],
      },
    },
    faceController.getAllEmbeddings
  );
}
