import { pgTable, uuid, varchar } from 'drizzle-orm/pg-core';

export const ppeItems = pgTable('ppe_items', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
});

export type PPEItem = typeof ppeItems.$inferSelect;
export type NewPPEItem = typeof ppeItems.$inferInsert;
