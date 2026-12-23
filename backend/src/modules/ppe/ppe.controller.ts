import { FastifyRequest, FastifyReply } from 'fastify';
import { ppeService } from './ppe.service.js';
import {
  createPpeItemSchema,
  updatePpeItemSchema,
  ppeItemIdParamSchema,
  updateZonePpeRequirementsSchema,
} from './ppe.schema.js';
import { zoneIdParamSchema } from '../zones/zone.schema.js';
import { sendSuccess } from '../../utils/response.js';

export class PpeController {
  async getAll(request: FastifyRequest, reply: FastifyReply) {
    const { search } = request.query as { search?: string };
    const items = await ppeService.getAllPpeItems(search);
    return sendSuccess(reply, items, 200);
  }

  async getById(request: FastifyRequest, reply: FastifyReply) {
    const { id } = ppeItemIdParamSchema.parse(request.params);
    const item = await ppeService.getPpeItemById(id);
    return sendSuccess(reply, item, 200);
  }

  async create(request: FastifyRequest, reply: FastifyReply) {
    const validated = createPpeItemSchema.parse(request.body);
    const created = await ppeService.createPpeItem(validated);
    return sendSuccess(reply, created, 201);
  }

  async update(request: FastifyRequest, reply: FastifyReply) {
    const { id } = ppeItemIdParamSchema.parse(request.params);
    const validated = updatePpeItemSchema.parse(request.body);
    const updated = await ppeService.updatePpeItem(id, validated);
    return sendSuccess(reply, updated, 200);
  }

  async delete(request: FastifyRequest, reply: FastifyReply) {
    const { id } = ppeItemIdParamSchema.parse(request.params);
    const deleted = await ppeService.deletePpeItem(id);
    return sendSuccess(reply, deleted, 200);
  }

  async updateZonePpeRequirements(request: FastifyRequest, reply: FastifyReply) {
    const { id: zoneId } = zoneIdParamSchema.parse(request.params);
    const validated = updateZonePpeRequirementsSchema.parse(request.body);
    const result = await ppeService.setZonePpeRequirements(zoneId, validated);
    return sendSuccess(reply, result, 200);
  }
}

export const ppeController = new PpeController();
