import { violationRepository } from './violation.repository.js';
import { notificationRepository } from '../notifications/notification.repository.js';
import { CreateViolationInput, UpdateViolationStatusInput, ViolationQueryInput } from './violation.schema.js';
import { NotFoundError } from '../../utils/errors.js';
import { storageService } from '../../integrations/supabase/storage.service.js';

export class ViolationService {
  async getViolations(query: ViolationQueryInput) {
    const result = await violationRepository.findPaginated(query);

    const enriched = result.items.map((item) => ({
      ...item,
      snapshotUrl: item.snapshot_storage_path
        ? item.snapshot_storage_path.startsWith('http')
          ? item.snapshot_storage_path
          : storageService.getPublicUrl(item.snapshot_storage_path)
        : null,
    }));

    return {
      items: enriched,
      pagination: result.pagination,
    };
  }

  async getViolationById(id: string) {
    const violation = await violationRepository.findById(id);
    if (!violation) throw new NotFoundError(`Violation incident with ID ${id}`);

    return {
      ...violation,
      snapshotUrl: violation.snapshot_storage_path
        ? violation.snapshot_storage_path.startsWith('http')
          ? violation.snapshot_storage_path
          : storageService.getPublicUrl(violation.snapshot_storage_path)
        : null,
    };
  }

  async createViolation(input: CreateViolationInput) {
    const violation = await violationRepository.create({
      detection_id: input.detection_id,
      employee_id: input.employee_id,
      zone_id: input.zone_id,
      ppe_item_id: input.ppe_item_id,
      severity: input.severity,
      status: input.status,
    });

    // Auto-create dashboard alert notification
    await notificationRepository.create({
      violation_id: violation.id,
      recipient_type: 'admin',
      channel: 'dashboard',
      status: 'pending',
    });

    return violation;
  }

  async updateStatus(id: string, input: UpdateViolationStatusInput, resolvedBy?: string) {
    await this.getViolationById(id);

    const updateData: any = {
      status: input.status,
    };

    if (input.status === 'Resolved') {
      updateData.resolved_by = (resolvedBy && resolvedBy !== '00000000-0000-0000-0000-000000000001') ? resolvedBy : null;
      updateData.resolved_at = new Date();
    }

    return violationRepository.update(id, updateData);
  }

  async deleteViolation(id: string) {
    await this.getViolationById(id);
    return violationRepository.delete(id);
  }
}

export const violationService = new ViolationService();
