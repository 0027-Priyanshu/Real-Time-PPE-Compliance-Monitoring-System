import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/pagination.js';

export const createViolationSchema = z.object({
  detection_id: z.string().uuid('Invalid detection UUID'),
  employee_id: z.string().uuid('Invalid employee UUID'),
  zone_id: z.string().uuid('Invalid zone UUID'),
  ppe_item_id: z.string().uuid('Invalid PPE item UUID'),
  severity: z.enum(['Low', 'Medium', 'High']).default('Medium'),
  status: z.enum(['Open', 'Pending', 'Resolved']).default('Open'),
});

export const updateViolationStatusSchema = z.object({
  status: z.enum(['Open', 'Pending', 'Resolved']),
});

export const violationIdParamSchema = z.object({
  id: z.string().uuid('Invalid violation UUID'),
});

export const violationQuerySchema = paginationQuerySchema.extend({
  employee_id: z.string().uuid().optional(),
  zone_id: z.string().uuid().optional(),
  severity: z.string().optional(),
  status: z.string().optional(),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
});

export type CreateViolationInput = z.infer<typeof createViolationSchema>;
export type UpdateViolationStatusInput = z.infer<typeof updateViolationStatusSchema>;
export type ViolationQueryInput = z.infer<typeof violationQuerySchema>;
