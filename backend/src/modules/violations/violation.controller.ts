import { FastifyRequest, FastifyReply } from 'fastify';
import { violationService } from './violation.service.js';
import {
  createViolationSchema,
  updateViolationStatusSchema,
  violationIdParamSchema,
  violationQuerySchema,
} from './violation.schema.js';
import { sendSuccess, sendPaginated } from '../../utils/response.js';

export class ViolationController {
  async getAll(request: FastifyRequest, reply: FastifyReply) {
    const query = violationQuerySchema.parse(request.query);
    const result = await violationService.getViolations(query);
    return sendPaginated(reply, result, 200);
  }

  async getById(request: FastifyRequest, reply: FastifyReply) {
    const { id } = violationIdParamSchema.parse(request.params);
    const violation = await violationService.getViolationById(id);
    return sendSuccess(reply, violation, 200);
  }

  async create(request: FastifyRequest, reply: FastifyReply) {
    const validated = createViolationSchema.parse(request.body);
    const created = await violationService.createViolation(validated);
    return sendSuccess(reply, created, 201);
  }

  async updateStatus(request: FastifyRequest, reply: FastifyReply) {
    const { id } = violationIdParamSchema.parse(request.params);
    const validated = updateViolationStatusSchema.parse(request.body);
    const adminId = request.user?.id;
    const updated = await violationService.updateStatus(id, validated, adminId);
    return sendSuccess(reply, updated, 200);
  }

  async delete(request: FastifyRequest, reply: FastifyReply) {
    const { id } = violationIdParamSchema.parse(request.params);
    const deleted = await violationService.deleteViolation(id);
    return sendSuccess(reply, deleted, 200);
  }
}

export const violationController = new ViolationController();
