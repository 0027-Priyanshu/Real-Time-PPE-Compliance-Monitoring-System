import { pgTable, uuid, varchar, integer, timestamp } from 'drizzle-orm/pg-core';
import { cameras } from './cameras.js';

export const sessions = pgTable('sessions', {
  id: uuid('id').defaultRandom().primaryKey(),
  camera_id: uuid('camera_id')
    .references(() => cameras.id, { onDelete: 'cascade' })
    .notNull(),
  mode: varchar('mode', { length: 50 }).default('live').notNull(),
  frame_interval_seconds: integer('frame_interval_seconds').default(1).notNull(),
  start_time: timestamp('start_time', { withTimezone: true }).defaultNow().notNull(),
  end_time: timestamp('end_time', { withTimezone: true }),
  status: varchar('status', { length: 50 }).default('running').notNull(),
  created_by: uuid('created_by'),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;
