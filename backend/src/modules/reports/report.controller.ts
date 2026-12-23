import { FastifyRequest, FastifyReply } from 'fastify';
import { reportService } from './report.service.js';
import { sendSuccess } from '../../utils/response.js';

export class ReportController {
  async getOverview(_request: FastifyRequest, reply: FastifyReply) {
    const data = await reportService.getReportsData();
    return sendSuccess(reply, data, 200);
  }

  async getEmployeeReport(request: FastifyRequest, reply: FastifyReply) {
    const { id } = request.params as { id: string };
    const report = await reportService.getEmployeeReport(id);
    return sendSuccess(reply, report, 200);
  }

  async exportPdf(_request: FastifyRequest, reply: FastifyReply) {
    const result = await reportService.exportReport('pdf');
    return sendSuccess(reply, result, 200);
  }

  async exportExcel(_request: FastifyRequest, reply: FastifyReply) {
    const result = await reportService.exportReport('excel');
    return sendSuccess(reply, result, 200);
  }
}

export const reportController = new ReportController();
