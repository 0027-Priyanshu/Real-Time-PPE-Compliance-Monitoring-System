import { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import { AppError } from '../utils/errors.js';
import { sendError } from '../utils/response.js';
import { logger } from '../utils/logger.js';

export function errorHandler(error: FastifyError | AppError | Error, request: FastifyRequest, reply: FastifyReply) {
  logger.error(
    {
      err: error,
      url: request.raw.url,
      method: request.raw.method,
      params: request.params,
      query: request.query,
    },
    'Request error caught in centralized error handler'
  );

  // Custom AppError handling
  if (error instanceof AppError) {
    return sendError(reply, error.message, error.statusCode, error.code, error.details);
  }

  // Zod schema validation errors
  if (error instanceof ZodError) {
    const formatted = error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    return sendError(reply, 'Request validation failed', 422, 'VALIDATION_ERROR', formatted);
  }

  // PostgreSQL unique constraint violation (23505)
  if ((error as any).code === '23505') {
    return sendError(reply, 'A record with this identifier already exists', 409, 'DUPLICATE_RECORD', {
      detail: (error as any).detail,
    });
  }

  // PostgreSQL foreign key constraint violation (23503)
  if ((error as any).code === '23503') {
    return sendError(
      reply,
      'Cannot perform operation due to existing related records or invalid reference',
      409,
      'FOREIGN_KEY_VIOLATION',
      { detail: (error as any).detail }
    );
  }

  // Fastify standard validation error
  if ((error as FastifyError).validation) {
    return sendError(reply, error.message, 400, 'BAD_REQUEST', (error as FastifyError).validation);
  }

  // Fallback internal server error
  return sendError(
    reply,
    process.env.NODE_ENV === 'production' ? 'Internal server error occurred' : error.message,
    500,
    'INTERNAL_SERVER_ERROR'
  );
}
