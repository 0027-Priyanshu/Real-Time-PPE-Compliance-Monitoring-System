import { cameraRepository } from './camera.repository.js';
import { CreateCameraInput, UpdateCameraInput, CameraQueryInput } from './camera.schema.js';
import { NotFoundError } from '../../utils/errors.js';

function maskRtspUrl(url?: string | null): string | null {
  if (!url) return null;
  // Replace password/credentials in rtsp://user:pass@host:port/path
  return url.replace(/rtsp:\/\/([^:]+):([^@]+)@/i, 'rtsp://$1:******@');
}

export class CameraService {
  async getAllCameras(query: CameraQueryInput) {
    const cams = await cameraRepository.findAll(query);
    return cams.map((cam) => ({
      ...cam,
      masked_rtsp_url: maskRtspUrl(cam.rtsp_url),
    }));
  }

  async getCameraById(id: string) {
    const cam = await cameraRepository.findById(id);
    if (!cam) throw new NotFoundError(`Camera with ID ${id}`);
    return {
      ...cam,
      masked_rtsp_url: maskRtspUrl(cam.rtsp_url),
    };
  }

  async createCamera(input: CreateCameraInput) {
    const created = await cameraRepository.create({
      name: input.name,
      camera_type: input.camera_type || 'PTZ 4K Dome',
      ip_address: input.ip_address || null,
      zone_id: input.zone_id || null,
      rtsp_url: input.rtsp_url || null,
      location_notes: input.location_notes || null,
      status: input.status,
    });
    return {
      ...created,
      masked_rtsp_url: maskRtspUrl(created.rtsp_url),
    };
  }

  async updateCamera(id: string, input: UpdateCameraInput) {
    await this.getCameraById(id);
    const updated = await cameraRepository.update(id, input as any);
    return {
      ...updated,
      masked_rtsp_url: maskRtspUrl(updated?.rtsp_url),
    };
  }

  async deleteCamera(id: string) {
    await this.getCameraById(id);
    return cameraRepository.delete(id);
  }
}

export const cameraService = new CameraService();
