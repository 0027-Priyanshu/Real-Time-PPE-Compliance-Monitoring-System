import { pgTable, uuid, varchar, timestamp, doublePrecision } from 'drizzle-orm/pg-core';
import { sessions } from './sessions.js';
import { employees } from './employees.js';

export const detections = pgTable('detections', {
  id: uuid('id').defaultRandom().primaryKey(),
  session_id: uuid('session_id')
    .references(() => sessions.id, { onDelete: 'cascade' })
    .notNull(),
  employee_id: uuid('employee_id').references(() => employees.id, { onDelete: 'set null' }),
  identification_method: varchar('identification_method', { length: 50 }).default('unknown').notNull(),
  detected_at: timestamp('detected_at', { withTimezone: true }).defaultNow().notNull(),
  snapshot_storage_path: varchar('snapshot_storage_path', { length: 500 }),
  confidence: doublePrecision('confidence'),
});

export type Detection = typeof detections.$inferSelect;
export type NewDetection = typeof detections.$inferInsert;
