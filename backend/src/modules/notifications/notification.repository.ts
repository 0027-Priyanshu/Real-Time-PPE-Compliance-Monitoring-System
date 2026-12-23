import { eq, desc, and, sql } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { notifications, NewNotification } from '../../db/schema/notifications.js';
import { violations } from '../../db/schema/violations.js';
import { employees } from '../../db/schema/employees.js';
import { ppeItems } from '../../db/schema/ppe-items.js';
import { zones } from '../../db/schema/zones.js';
import { NotificationQueryInput } from './notification.schema.js';
import { getPaginationOffset, buildPaginationMeta } from '../../utils/pagination.js';

export class NotificationRepository {
  async findPaginated(query: NotificationQueryInput) {
    const { page, limit, recipient_type, channel, status } = query;
    const offset = getPaginationOffset(page, limit);

    const conditions = [];
    if (recipient_type) conditions.push(eq(notifications.recipient_type, recipient_type));
    if (channel) conditions.push(eq(notifications.channel, channel));
    if (status) conditions.push(eq(notifications.status, status));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const countResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(notifications)
      .where(whereClause);

    const total = countResult[0]?.count || 0;

    const items = await db
      .select({
        id: notifications.id,
        violation_id: notifications.violation_id,
        recipient_type: notifications.recipient_type,
        recipient_id: notifications.recipient_id,
        channel: notifications.channel,
        whatsapp_template_name: notifications.whatsapp_template_name,
        provider_message_id: notifications.provider_message_id,
        status: notifications.status,
        sent_at: notifications.sent_at,
        created_at: notifications.created_at,
        employee_name: employees.name,
        employee_code: employees.employee_code,
        zone_name: zones.name,
        missing_ppe: ppeItems.name,
        severity: violations.severity,
      })
      .from(notifications)
      .leftJoin(violations, eq(notifications.violation_id, violations.id))
      .leftJoin(employees, eq(violations.employee_id, employees.id))
      .leftJoin(zones, eq(violations.zone_id, zones.id))
      .leftJoin(ppeItems, eq(violations.ppe_item_id, ppeItems.id))
      .where(whereClause)
      .orderBy(desc(notifications.created_at))
      .limit(limit)
      .offset(offset);

    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  }

  async findById(id: string) {
    const result = await db.select().from(notifications).where(eq(notifications.id, id)).limit(1);
    return result[0] || null;
  }

  async create(data: NewNotification) {
    const result = await db.insert(notifications).values(data).returning();
    return result[0];
  }

  async update(id: string, data: Partial<NewNotification>) {
    const result = await db.update(notifications).set(data).where(eq(notifications.id, id)).returning();
    return result[0] || null;
  }
}

export const notificationRepository = new NotificationRepository();
