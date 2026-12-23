import { pgTable, uuid, varchar, boolean, timestamp, date, AnyPgColumn } from 'drizzle-orm/pg-core';
import { departments } from './departments.js';
import { zones } from './zones.js';

export const employees = pgTable('employees', {
  id: uuid('id').defaultRandom().primaryKey(),
  employee_code: varchar('employee_code', { length: 50 }).notNull().unique(),
  name: varchar('name', { length: 255 }).notNull(),
  designation: varchar('designation', { length: 255 }).default('Worker'),
  department_name: varchar('department_name', { length: 255 }),
  joining_date: date('joining_date'),
  email: varchar('email', { length: 255 }),
  phone: varchar('phone', { length: 50 }),
  whatsapp_opt_in: boolean('whatsapp_opt_in').default(false).notNull(),
  rfid_badge_id: varchar('rfid_badge_id', { length: 100 }),
  department_id: uuid('department_id').references(() => departments.id, { onDelete: 'set null' }),
  zone_id: uuid('zone_id').references(() => zones.id, { onDelete: 'set null' }),
  supervisor_id: uuid('supervisor_id').references((): AnyPgColumn => employees.id, { onDelete: 'set null' }),
  photo_storage_path: varchar('photo_storage_path', { length: 500 }),
  status: varchar('status', { length: 50 }).default('Active').notNull(),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updated_at: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export type Employee = typeof employees.$inferSelect;
export type NewEmployee = typeof employees.$inferInsert;
