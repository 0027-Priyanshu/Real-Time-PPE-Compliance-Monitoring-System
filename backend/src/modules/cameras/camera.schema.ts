import { z } from 'zod';

export const createCameraSchema = z.object({
  name: z.string().min(2, 'Camera name must be at least 2 characters').max(255),
  camera_type: z.string().max(100).optional().default('PTZ 4K Dome'),
  ip_address: z.string().max(100).optional().or(z.literal('')),
  zone_id: z.string().uuid().optional().nullable(),
  rtsp_url: z.string().max(500).optional().or(z.literal('')),
  location_notes: z.string().max(500).optional().or(z.literal('')),
  status: z.enum(['Online', 'Maintenance', 'Offline', 'online', 'maintenance', 'offline', 'active', 'inactive']).default('Online'),
});

export const updateCameraSchema = z.object({
  name: z.string().min(2).max(255).optional(),
  camera_type: z.string().max(100).optional(),
  ip_address: z.string().max(100).optional().or(z.literal('')),
  zone_id: z.string().uuid().optional().nullable(),
  rtsp_url: z.string().max(500).optional().or(z.literal('')),
  location_notes: z.string().max(500).optional().or(z.literal('')),
  status: z.enum(['Online', 'Maintenance', 'Offline', 'online', 'maintenance', 'offline', 'active', 'inactive']).optional(),
});

export const cameraIdParamSchema = z.object({
  id: z.string().uuid('Invalid camera UUID'),
});

export const cameraQuerySchema = z.object({
  zone_id: z.string().uuid().optional(),
  status: z.string().optional(),
  search: z.string().optional(),
});

export type CreateCameraInput = z.infer<typeof createCameraSchema>;
export type UpdateCameraInput = z.infer<typeof updateCameraSchema>;
export type CameraQueryInput = z.infer<typeof cameraQuerySchema>;
