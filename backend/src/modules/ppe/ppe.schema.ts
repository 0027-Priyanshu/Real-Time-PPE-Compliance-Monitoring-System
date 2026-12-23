import { z } from 'zod';

export const createPpeItemSchema = z.object({
  name: z.string().min(2, 'PPE item name must be at least 2 characters').max(255),
});

export const updatePpeItemSchema = z.object({
  name: z.string().min(2).max(255).optional(),
});

export const ppeItemIdParamSchema = z.object({
  id: z.string().uuid('Invalid PPE item UUID'),
});

export const updateZonePpeRequirementsSchema = z.object({
  ppe_item_ids: z.array(
    z.object({
      ppe_item_id: z.string().uuid('Invalid PPE item UUID'),
      mandatory: z.boolean().default(true),
    })
  ),
});

export type CreatePpeItemInput = z.infer<typeof createPpeItemSchema>;
export type UpdatePpeItemInput = z.infer<typeof updatePpeItemSchema>;
export type UpdateZonePpeRequirementsInput = z.infer<typeof updateZonePpeRequirementsSchema>;
