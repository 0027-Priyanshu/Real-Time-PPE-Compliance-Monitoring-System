import { pgTable, uuid, varchar, timestamp } from 'drizzle-orm/pg-core';
import { departments } from './departments.js';

export const zones = pgTable('zones', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  department_id: uuid('department_id')
    .references(() => departments.id, { onDelete: 'restrict' })
    .notNull(),
  risk_level: varchar('risk_level', { length: 50 }).default('Low').notNull(),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export type Zone = typeof zones.$inferSelect;
export type NewZone = typeof zones.$inferInsert;
