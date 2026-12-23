import { pgTable, uuid, varchar, timestamp } from 'drizzle-orm/pg-core';
import { violations } from './violations.js';

export const notifications = pgTable('notifications', {
  id: uuid('id').defaultRandom().primaryKey(),
  violation_id: uuid('violation_id')
    .references(() => violations.id, { onDelete: 'cascade' })
    .notNull(),
  recipient_type: varchar('recipient_type', { length: 50 }).default('admin').notNull(),
  recipient_id: uuid('recipient_id'),
  channel: varchar('channel', { length: 50 }).default('dashboard').notNull(),
  whatsapp_template_name: varchar('whatsapp_template_name', { length: 100 }),
  provider_message_id: varchar('provider_message_id', { length: 255 }),
  status: varchar('status', { length: 50 }).default('pending').notNull(),
  sent_at: timestamp('sent_at', { withTimezone: true }),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export type Notification = typeof notifications.$inferSelect;
export type NewNotification = typeof notifications.$inferInsert;
