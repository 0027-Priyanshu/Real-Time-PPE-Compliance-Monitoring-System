import { z } from 'zod';

export const createZoneSchema = z.object({
  name: z.string().min(2, 'Zone name must be at least 2 characters').max(255),
  department_id: z.string().uuid('Invalid department UUID'),
  risk_level: z.enum(['Low', 'Moderate', 'High']).default('Low'),
});

export const updateZoneSchema = z.object({
  name: z.string().min(2).max(255).optional(),
  department_id: z.string().uuid().optional(),
  risk_level: z.enum(['Low', 'Moderate', 'High']).optional(),
});

export const zoneIdParamSchema = z.object({
  id: z.string().uuid('Invalid zone UUID'),
});

export type CreateZoneInput = z.infer<typeof createZoneSchema>;
export type UpdateZoneInput = z.infer<typeof updateZoneSchema>;
