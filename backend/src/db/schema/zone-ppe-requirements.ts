import { pgTable, uuid, boolean, primaryKey } from 'drizzle-orm/pg-core';
import { zones } from './zones.js';
import { ppeItems } from './ppe-items.js';

export const zonePpeRequirements = pgTable(
  'zone_ppe_requirements',
  {
    zone_id: uuid('zone_id')
      .references(() => zones.id, { onDelete: 'cascade' })
      .notNull(),
    ppe_item_id: uuid('ppe_item_id')
      .references(() => ppeItems.id, { onDelete: 'cascade' })
      .notNull(),
    mandatory: boolean('mandatory').default(true).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.zone_id, table.ppe_item_id] }),
  ]
);

export type ZonePpeRequirement = typeof zonePpeRequirements.$inferSelect;
export type NewZonePpeRequirement = typeof zonePpeRequirements.$inferInsert;
