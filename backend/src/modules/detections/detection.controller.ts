import { FastifyRequest, FastifyReply } from 'fastify';
import { detectionService } from './detection.service.js';
import { createDetectionSchema, detectionIdParamSchema, detectionQuerySchema } from './detection.schema.js';
import { sendSuccess, sendPaginated } from '../../utils/response.js';

export class DetectionController {
  async getAll(request: FastifyRequest, reply: FastifyReply) {
    const query = detectionQuerySchema.parse(request.query);
    const result = await detectionService.getDetections(query);
    return sendPaginated(reply, result, 200);
  }

  async getById(request: FastifyRequest, reply: FastifyReply) {
    const { id } = detectionIdParamSchema.parse(request.params);
    const detection = await detectionService.getDetectionById(id);
    return sendSuccess(reply, detection, 200);
  }

  async create(request: FastifyRequest, reply: FastifyReply) {
    const validated = createDetectionSchema.parse(request.body);
    const created = await detectionService.createDetection(validated);
    return sendSuccess(reply, created, 201);
  }
}

export const detectionController = new DetectionController();
