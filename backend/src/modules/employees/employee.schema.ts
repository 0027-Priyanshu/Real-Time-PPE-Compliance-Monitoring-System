import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/pagination.js';

export const createEmployeeSchema = z.object({
  employee_code: z.string().min(2).max(50),
  name: z.string().min(2, 'Name must be at least 2 characters').max(255),
  designation: z.string().max(255).optional().default('Worker'),
  department_name: z.string().max(255).optional().or(z.literal('')),
  joining_date: z.string().optional().or(z.literal('')),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().max(50).optional().or(z.literal('')),
  whatsapp_opt_in: z.boolean().default(false),
  rfid_badge_id: z.string().max(100).optional().or(z.literal('')),
  department_id: z.string().uuid().optional().nullable(),
  zone_id: z.string().uuid().optional().nullable(),
  supervisor_id: z.string().uuid().optional().nullable(),
  photo_storage_path: z.string().max(500).optional().or(z.literal('')),
  status: z.enum(['Active', 'On Leave', 'Inactive', 'active', 'on leave', 'inactive']).default('Active'),
});

export const updateEmployeeSchema = z.object({
  employee_code: z.string().min(2).max(50).optional(),
  name: z.string().min(2).max(255).optional(),
  designation: z.string().max(255).optional(),
  department_name: z.string().max(255).optional().or(z.literal('')),
  joining_date: z.string().optional().or(z.literal('')),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().max(50).optional().or(z.literal('')),
  whatsapp_opt_in: z.boolean().optional(),
  rfid_badge_id: z.string().max(100).optional().or(z.literal('')),
  department_id: z.string().uuid().optional().nullable(),
  zone_id: z.string().uuid().optional().nullable(),
  supervisor_id: z.string().uuid().optional().nullable(),
  photo_storage_path: z.string().max(500).optional().or(z.literal('')),
  status: z.enum(['Active', 'On Leave', 'Inactive', 'active', 'on leave', 'inactive']).optional(),
});

export const employeeQuerySchema = paginationQuerySchema.extend({
  department_id: z.string().uuid().optional(),
  zone_id: z.string().uuid().optional(),
  status: z.string().optional(),
});

export const employeeIdParamSchema = z.object({
  id: z.string().uuid('Invalid employee UUID'),
});

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
export type EmployeeQueryInput = z.infer<typeof employeeQuerySchema>;
