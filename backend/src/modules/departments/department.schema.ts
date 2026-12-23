import { z } from 'zod';

export const createDepartmentSchema = z.object({
  name: z.string().min(2, 'Department name must be at least 2 characters').max(255),
});

export const updateDepartmentSchema = z.object({
  name: z.string().min(2).max(255).optional(),
});

export const departmentIdParamSchema = z.object({
  id: z.string().uuid('Invalid department UUID'),
});

export type CreateDepartmentInput = z.infer<typeof createDepartmentSchema>;
export type UpdateDepartmentInput = z.infer<typeof updateDepartmentSchema>;
