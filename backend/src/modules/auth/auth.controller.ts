import { FastifyRequest, FastifyReply } from 'fastify';
import { authService } from './auth.service.js';
import { loginSchema } from './auth.schema.js';
import { sendSuccess } from '../../utils/response.js';

export class AuthController {
  async login(request: FastifyRequest, reply: FastifyReply) {
    const validated = loginSchema.parse(request.body);
    const result = await authService.login(validated);
    return sendSuccess(reply, result, 200);
  }

  async logout(_request: FastifyRequest, reply: FastifyReply) {
    const result = await authService.logout();
    return sendSuccess(reply, result, 200);
  }

  async me(request: FastifyRequest, reply: FastifyReply) {
    const user = request.user!;
    const result = await authService.getMe(user.id);
    return sendSuccess(reply, result, 200);
  }
}

export const authController = new AuthController();
