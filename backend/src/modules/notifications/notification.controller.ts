import { FastifyRequest, FastifyReply } from 'fastify';
import { notificationService } from './notification.service.js';
import {
  createNotificationSchema,
  updateNotificationStatusSchema,
  notificationIdParamSchema,
  notificationQuerySchema,
} from './notification.schema.js';
import { sendSuccess, sendPaginated } from '../../utils/response.js';

export class NotificationController {
  async getAll(request: FastifyRequest, reply: FastifyReply) {
    const query = notificationQuerySchema.parse(request.query);
    const result = await notificationService.getNotifications(query);
    return sendPaginated(reply, result, 200);
  }

  async getById(request: FastifyRequest, reply: FastifyReply) {
    const { id } = notificationIdParamSchema.parse(request.params);
    const notification = await notificationService.getNotificationById(id);
    return sendSuccess(reply, notification, 200);
  }

  async create(request: FastifyRequest, reply: FastifyReply) {
    const validated = createNotificationSchema.parse(request.body);
    const created = await notificationService.createNotification(validated);
    return sendSuccess(reply, created, 201);
  }

  async updateStatus(request: FastifyRequest, reply: FastifyReply) {
    const { id } = notificationIdParamSchema.parse(request.params);
    const validated = updateNotificationStatusSchema.parse(request.body);
    const updated = await notificationService.updateStatus(id, validated);
    return sendSuccess(reply, updated, 200);
  }
}

export const notificationController = new NotificationController();
