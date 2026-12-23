import { FastifyRequest, FastifyReply } from 'fastify';
import { cameraService } from './camera.service.js';
import { createCameraSchema, updateCameraSchema, cameraIdParamSchema, cameraQuerySchema } from './camera.schema.js';
import { sendSuccess } from '../../utils/response.js';

export class CameraController {
  async getAll(request: FastifyRequest, reply: FastifyReply) {
    const query = cameraQuerySchema.parse(request.query);
    const cameras = await cameraService.getAllCameras(query);
    return sendSuccess(reply, cameras, 200);
  }

  async getById(request: FastifyRequest, reply: FastifyReply) {
    const { id } = cameraIdParamSchema.parse(request.params);
    const camera = await cameraService.getCameraById(id);
    return sendSuccess(reply, camera, 200);
  }

  async create(request: FastifyRequest, reply: FastifyReply) {
    const validated = createCameraSchema.parse(request.body);
    const created = await cameraService.createCamera(validated);
    return sendSuccess(reply, created, 201);
  }

  async update(request: FastifyRequest, reply: FastifyReply) {
    const { id } = cameraIdParamSchema.parse(request.params);
    const validated = updateCameraSchema.parse(request.body);
    const updated = await cameraService.updateCamera(id, validated);
    return sendSuccess(reply, updated, 200);
  }

  async delete(request: FastifyRequest, reply: FastifyReply) {
    const { id } = cameraIdParamSchema.parse(request.params);
    const deleted = await cameraService.deleteCamera(id);
    return sendSuccess(reply, deleted, 200);
  }
}

export const cameraController = new CameraController();
