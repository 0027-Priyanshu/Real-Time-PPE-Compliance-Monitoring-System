import { FastifyInstance } from 'fastify';
import { dashboardController } from './dashboard.controller.js';
import { adminAuthMiddleware } from '../../middleware/auth.middleware.js';

export async function dashboardRoutes(app: FastifyInstance) {
  app.addHook('preHandler', adminAuthMiddleware);

  app.get(
    '/overview',
    {
      schema: {
        description: 'Get executive dashboard KPIs, compliance charts & summary',
        tags: ['Dashboard'],
      },
    },
    dashboardController.getOverview
  );

  app.get(
    '/recent-violations',
    {
      schema: {
        description: 'Get latest live violation feed for dashboard stream',
        tags: ['Dashboard'],
      },
    },
    dashboardController.getRecentViolations
  );

  app.get(
    '/camera-status',
    {
      schema: {
        description: 'Get online/maintenance status summary for all camera streams',
        tags: ['Dashboard'],
      },
    },
    dashboardController.getCameraStatus
  );

  app.get(
    '/violation-trend',
    {
      schema: {
        description: 'Get historical violation category trends',
        tags: ['Dashboard'],
      },
    },
    dashboardController.getViolationTrend
  );

  app.get(
    '/zone-stats',
    {
      schema: {
        description: 'Get safety compliance statistics grouped by plant zone',
        tags: ['Dashboard'],
      },
    },
    dashboardController.getZoneStats
  );
}
