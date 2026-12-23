import { FastifyReply, FastifyRequest } from 'fastify';
import crypto from 'crypto';

export async function requestIdMiddleware(request: FastifyRequest, reply: FastifyReply) {
  const reqId = (request.headers['x-request-id'] as string) || crypto.randomUUID();
  request.headers['x-request-id'] = reqId;
  reply.header('x-request-id', reqId);
}
