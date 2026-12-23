import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/pagination.js';

export const startSessionSchema = z.object({
  camera_id: z.string().uuid('Invalid camera UUID'),
  mode: z.enum(['live', 'scheduled', 'manual']).default('live'),
  frame_interval_seconds: z.number().int().min(1).max(60).default(1),
});

export const sessionIdParamSchema = z.object({
  id: z.string().uuid('Invalid session UUID'),
});

export const sessionQuerySchema = paginationQuerySchema.extend({
  camera_id: z.string().uuid().optional(),
  status: z.string().optional(),
});

export type StartSessionInput = z.infer<typeof startSessionSchema>;
export type SessionQueryInput = z.infer<typeof sessionQuerySchema>;
