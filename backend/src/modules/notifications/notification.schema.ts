import { z } from 'zod';
import { paginationQuerySchema } from '../../utils/pagination.js';

export const createNotificationSchema = z.object({
  violation_id: z.string().uuid('Invalid violation UUID'),
  recipient_type: z.enum(['admin', 'supervisor', 'employee']).default('admin'),
  recipient_id: z.string().uuid().optional().nullable(),
  channel: z.enum(['dashboard', 'whatsapp', 'sms', 'email']).default('dashboard'),
  whatsapp_template_name: z.string().max(100).optional().nullable(),
  status: z.enum(['pending', 'sent', 'failed', 'read']).default('pending'),
});

export const updateNotificationStatusSchema = z.object({
  status: z.enum(['pending', 'sent', 'failed', 'read']),
});

export const notificationIdParamSchema = z.object({
  id: z.string().uuid('Invalid notification UUID'),
});

export const notificationQuerySchema = paginationQuerySchema.extend({
  recipient_type: z.string().optional(),
  channel: z.string().optional(),
  status: z.string().optional(),
});

export type CreateNotificationInput = z.infer<typeof createNotificationSchema>;
export type UpdateNotificationStatusInput = z.infer<typeof updateNotificationStatusSchema>;
export type NotificationQueryInput = z.infer<typeof notificationQuerySchema>;
