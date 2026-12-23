import { FastifyReply } from 'fastify';
import { ApiResponse, PaginatedResult } from '../types/common.js';

export function sendSuccess<T>(reply: FastifyReply, data: T, statusCode = 200, meta?: Record<string, unknown>) {
  const payload: ApiResponse<T> = {
    success: true,
    data,
    ...(meta ? { meta } : {}),
  };
  return reply.status(statusCode).send(payload);
}

export function sendPaginated<T>(reply: FastifyReply, result: PaginatedResult<T>, statusCode = 200) {
  return reply.status(statusCode).send({
    success: true,
    data: result.items,
    pagination: result.pagination,
  });
}

export function sendError(
  reply: FastifyReply,
  message: string,
  statusCode = 500,
  code = 'INTERNAL_ERROR',
  details?: unknown
) {
  const payload: ApiResponse = {
    success: false,
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
    },
  };
  return reply.status(statusCode).send(payload);
}
