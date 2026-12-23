import { sessionRepository } from './session.repository.js';
import { cameraRepository } from '../cameras/camera.repository.js';
import { zoneRepository } from '../zones/zone.repository.js';
import { StartSessionInput, SessionQueryInput } from './session.schema.js';
import { NotFoundError, BadRequestError } from '../../utils/errors.js';
import { aiClient } from '../../integrations/ai/ai-client.js';

export class SessionService {
  async getSessions(query: SessionQueryInput) {
    return sessionRepository.findPaginated(query);
  }

  async getSessionById(id: string) {
    const session = await sessionRepository.findById(id);
    if (!session) throw new NotFoundError(`Monitoring session with ID ${id}`);
    return session;
  }

  async startSession(input: StartSessionInput, adminId?: string) {
    // 1. Validate camera exists
    const camera = await cameraRepository.findById(input.camera_id);
    if (!camera) throw new NotFoundError(`Camera with ID ${input.camera_id}`);

    if (camera.status === 'Offline') {
      throw new BadRequestError(`Cannot start monitoring on Offline camera '${camera.name}'`);
    }

    // 2. Fetch required PPE for the camera's zone (fallback to standard gear if unconfigured)
    let requiredPpeNames: string[] = [];
    if (camera.zone_id) {
      const requirements = await zoneRepository.getZonePpeRequirements(camera.zone_id);
      requiredPpeNames = requirements
        .filter((r) => r.mandatory && r.ppe_name)
        .map((r) => r.ppe_name as string);
    }
    if (requiredPpeNames.length === 0) {
      requiredPpeNames = ['Hardhat', 'Safety Vest'];
    }

    // 3. Create active session record in DB (guard dummy dev admin token from violating FK)
    const effectiveAdminId = (adminId && adminId !== '00000000-0000-0000-0000-000000000001') ? adminId : null;

    const session = await sessionRepository.create({
      camera_id: input.camera_id,
      mode: input.mode,
      frame_interval_seconds: input.frame_interval_seconds,
      start_time: new Date(),
      status: 'running',
      created_by: effectiveAdminId,
    });

    // 4. Notify Python AI worker to initiate RTSP inference loop
    const aiResult = await aiClient.startStreamProcessing({
      sessionId: session.id,
      cameraId: camera.id,
      rtspUrl: (camera.rtsp_url === 'rtsp://0:554/live' || camera.rtsp_url?.toLowerCase() === 'webcam') ? '0' : (camera.rtsp_url || '0'),
      zoneId: camera.zone_id || '',
      requiredPpe: requiredPpeNames,
      frameIntervalSeconds: input.frame_interval_seconds,
    });

    return {
      session,
      camera: {
        id: camera.id,
        name: camera.name,
        zone_name: camera.zone_name,
      },
      aiWorker: aiResult,
    };
  }

  async stopSession(id: string) {
    const session = await this.getSessionById(id);

    if (session.status === 'stopped') {
      return { session, message: 'Session is already stopped' };
    }

    const updated = await sessionRepository.update(id, {
      status: 'stopped',
      end_time: new Date(),
    });

    // Notify AI worker to stop pipeline
    await aiClient.stopStreamProcessing({ sessionId: id });

    return {
      session: updated,
      message: 'Monitoring session stopped successfully',
    };
  }
}

export const sessionService = new SessionService();
