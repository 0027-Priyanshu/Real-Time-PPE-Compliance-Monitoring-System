import { FastifyRequest, FastifyReply } from 'fastify';
import { dashboardService } from './dashboard.service.js';
import { sendSuccess } from '../../utils/response.js';

export class DashboardController {
  async getOverview(_request: FastifyRequest, reply: FastifyReply) {
    const overview = await dashboardService.getOverview();
    return sendSuccess(reply, overview, 200);
  }

  async getRecentViolations(request: FastifyRequest, reply: FastifyReply) {
    const { limit } = request.query as { limit?: string };
    const parsedLimit = limit ? parseInt(limit, 10) : 5;
    const violations = await dashboardService.getRecentViolations(parsedLimit);
    return sendSuccess(reply, violations, 200);
  }

  async getCameraStatus(request: FastifyRequest, reply: FastifyReply) {
    const { limit } = request.query as { limit?: string };
    const parsedLimit = limit ? parseInt(limit, 10) : 10;
    const status = await dashboardService.getCameraStatus(parsedLimit);
    return sendSuccess(reply, status, 200);
  }

  async getViolationTrend(_request: FastifyRequest, reply: FastifyReply) {
    const trends = await dashboardService.getViolationTrends();
    return sendSuccess(reply, trends, 200);
  }

  async getZoneStats(_request: FastifyRequest, reply: FastifyReply) {
    const zoneStats = await dashboardService.getZoneStats();
    return sendSuccess(reply, zoneStats, 200);
  }
}

export const dashboardController = new DashboardController();
