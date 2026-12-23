import { z } from 'zod';

export const faceEnrollmentSchema = z.object({
  photo_storage_path: z.string().optional(),
  image_base64: z.string().optional(),
});

export const employeeFaceParamSchema = z.object({
  id: z.string().uuid('Invalid employee UUID'),
});

export type FaceEnrollmentInput = z.infer<typeof faceEnrollmentSchema>;
