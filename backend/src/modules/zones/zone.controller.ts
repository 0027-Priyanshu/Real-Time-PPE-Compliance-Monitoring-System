import { FastifyRequest, FastifyReply } from 'fastify';
import { zoneService } from './zone.service.js';
import { createZoneSchema, updateZoneSchema, zoneIdParamSchema } from './zone.schema.js';
import { sendSuccess } from '../../utils/response.js';

export class ZoneController {
  async getAll(request: FastifyRequest, reply: FastifyReply) {
    const { department_id, search } = request.query as { department_id?: string; search?: string };
    const zones = await zoneService.getAllZones(department_id, search);
    return sendSuccess(reply, zones, 200);
  }

  async getById(request: FastifyRequest, reply: FastifyReply) {
    const { id } = zoneIdParamSchema.parse(request.params);
    const zone = await zoneService.getZoneById(id);
    return sendSuccess(reply, zone, 200);
  }

  async getZonePpe(request: FastifyRequest, reply: FastifyReply) {
    const { id } = zoneIdParamSchema.parse(request.params);
    const ppe = await zoneService.getZonePpe(id);
    return sendSuccess(reply, ppe, 200);
  }

  async create(request: FastifyRequest, reply: FastifyReply) {
    const validated = createZoneSchema.parse(request.body);
    const created = await zoneService.createZone(validated);
    return sendSuccess(reply, created, 201);
  }

  async update(request: FastifyRequest, reply: FastifyReply) {
    const { id } = zoneIdParamSchema.parse(request.params);
    const validated = updateZoneSchema.parse(request.body);
    const updated = await zoneService.updateZone(id, validated);
    return sendSuccess(reply, updated, 200);
  }

  async delete(request: FastifyRequest, reply: FastifyReply) {
    const { id } = zoneIdParamSchema.parse(request.params);
    const deleted = await zoneService.deleteZone(id);
    return sendSuccess(reply, deleted, 200);
  }
}

export const zoneController = new ZoneController();
