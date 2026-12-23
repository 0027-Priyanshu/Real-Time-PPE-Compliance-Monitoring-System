import { pgTable, uuid, varchar, timestamp } from 'drizzle-orm/pg-core';
import { detections } from './detections.js';
import { employees } from './employees.js';
import { zones } from './zones.js';
import { ppeItems } from './ppe-items.js';

export const violations = pgTable('violations', {
  id: uuid('id').defaultRandom().primaryKey(),
  detection_id: uuid('detection_id')
    .references(() => detections.id, { onDelete: 'cascade' })
    .notNull(),
  employee_id: uuid('employee_id')
    .references(() => employees.id, { onDelete: 'cascade' })
    .notNull(),
  zone_id: uuid('zone_id')
    .references(() => zones.id, { onDelete: 'cascade' })
    .notNull(),
  ppe_item_id: uuid('ppe_item_id')
    .references(() => ppeItems.id, { onDelete: 'cascade' })
    .notNull(),
  severity: varchar('severity', { length: 50 }).default('Medium').notNull(),
  status: varchar('status', { length: 50 }).default('Open').notNull(),
  resolved_by: uuid('resolved_by'),
  resolved_at: timestamp('resolved_at', { withTimezone: true }),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export type Violation = typeof violations.$inferSelect;
export type NewViolation = typeof violations.$inferInsert;
