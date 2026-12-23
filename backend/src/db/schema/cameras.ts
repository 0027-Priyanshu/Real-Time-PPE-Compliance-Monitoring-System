import { pgTable, uuid, varchar } from 'drizzle-orm/pg-core';
import { zones } from './zones.js';

export const cameras = pgTable('cameras', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  camera_type: varchar('camera_type', { length: 100 }).default('PTZ 4K Dome'),
  ip_address: varchar('ip_address', { length: 100 }),
  zone_id: uuid('zone_id').references(() => zones.id, { onDelete: 'set null' }),
  rtsp_url: varchar('rtsp_url', { length: 500 }),
  location_notes: varchar('location_notes', { length: 500 }),
  status: varchar('status', { length: 50 }).default('Online').notNull(),
});

export type Camera = typeof cameras.$inferSelect;
export type NewCamera = typeof cameras.$inferInsert;
