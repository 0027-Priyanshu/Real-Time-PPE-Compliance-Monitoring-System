import { pgTable, uuid, timestamp, customType } from 'drizzle-orm/pg-core';
import { employees } from './employees.js';

// Custom pgvector type for Drizzle
export const vector = customType<{ data: number[]; driverData: string }>({
  dataType() {
    return 'vector(512)';
  },
  toDriver(value: number[]): string {
    return `[${value.join(',')}]`;
  },
  fromDriver(value: string): number[] {
    if (typeof value !== 'string') return [];
    return value
      .replace(/[\[\]]/g, '')
      .split(',')
      .map(Number);
  },
});

export const faceEmbeddings = pgTable('face_embeddings', {
  id: uuid('id').defaultRandom().primaryKey(),
  employee_id: uuid('employee_id')
    .references(() => employees.id, { onDelete: 'cascade' })
    .notNull(),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  embedding: vector('embedding'),
});

export type FaceEmbedding = typeof faceEmbeddings.$inferSelect;
export type NewFaceEmbedding = typeof faceEmbeddings.$inferInsert;
