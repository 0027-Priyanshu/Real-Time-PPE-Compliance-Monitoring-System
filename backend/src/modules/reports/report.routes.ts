import { FastifyInstance } from 'fastify';
import { reportController } from './report.controller.js';
import { adminAuthMiddleware } from '../../middleware/auth.middleware.js';

export async function reportRoutes(app: FastifyInstance) {
  app.addHook('preHandler', adminAuthMiddleware);

  app.get(
    '/',
    {
      schema: {
        description: 'Get comprehensive safety audit statistics and reports',
        tags: ['Reports'],
      },
    },
    reportController.getOverview
  );

  app.get(
    '/employee/:id',
    {
      schema: {
        description: 'Get safety compliance history for a specific worker',
        tags: ['Reports'],
      },
    },
    reportController.getEmployeeReport
  );

  app.get(
    '/export/pdf',
    {
      schema: {
        description: 'Generate and export safety compliance audit as PDF',
        tags: ['Reports'],
      },
    },
    reportController.exportPdf
  );

  app.get(
    '/export/excel',
    {
      schema: {
        description: 'Generate and export safety compliance audit as Excel / CSV',
        tags: ['Reports'],
      },
    },
    reportController.exportExcel
  );
}
