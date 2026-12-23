import { notificationRepository } from './notification.repository.js';
import {
  CreateNotificationInput,
  UpdateNotificationStatusInput,
  NotificationQueryInput,
} from './notification.schema.js';
import { NotFoundError } from '../../utils/errors.js';

export class NotificationService {
  async getNotifications(query: NotificationQueryInput) {
    return notificationRepository.findPaginated(query);
  }

  async getNotificationById(id: string) {
    const notif = await notificationRepository.findById(id);
    if (!notif) throw new NotFoundError(`Notification with ID ${id}`);
    return notif;
  }

  async createNotification(input: CreateNotificationInput) {
    return notificationRepository.create({
      violation_id: input.violation_id,
      recipient_type: input.recipient_type,
      recipient_id: input.recipient_id || null,
      channel: input.channel,
      whatsapp_template_name: input.whatsapp_template_name || null,
      status: input.status,
    });
  }

  async updateStatus(id: string, input: UpdateNotificationStatusInput) {
    await this.getNotificationById(id);
    return notificationRepository.update(id, {
      status: input.status,
    });
  }
}

export const notificationService = new NotificationService();
