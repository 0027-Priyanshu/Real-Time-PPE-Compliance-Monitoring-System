import { FastifyRequest, FastifyReply } from 'fastify';
import { sessionService } from './session.service.js';
import { startSessionSchema, sessionIdParamSchema, sessionQuerySchema } from './session.schema.js';
import { sendSuccess, sendPaginated } from '../../utils/response.js';

export class SessionController {
  async getAll(request: FastifyRequest, reply: FastifyReply) {
    const query = sessionQuerySchema.parse(request.query);
    const result = await sessionService.getSessions(query);
    return sendPaginated(reply, result, 200);
  }

  async getById(request: FastifyRequest, reply: FastifyReply) {
    const { id } = sessionIdParamSchema.parse(request.params);
    const session = await sessionService.getSessionById(id);
    return sendSuccess(reply, session, 200);
  }

  async start(request: FastifyRequest, reply: FastifyReply) {
    const validated = startSessionSchema.parse(request.body);
    const adminId = request.user?.id;
    const result = await sessionService.startSession(validated, adminId);
    return sendSuccess(reply, result, 201);
  }

  async stop(request: FastifyRequest, reply: FastifyReply) {
    const { id } = sessionIdParamSchema.parse(request.params);
    const result = await sessionService.stopSession(id);
    return sendSuccess(reply, result, 200);
  }
}

export const sessionController = new SessionController();
