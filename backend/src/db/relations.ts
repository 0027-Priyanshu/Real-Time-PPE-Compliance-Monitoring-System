import { relations } from 'drizzle-orm';
import {
  departments,
  zones,
  ppeItems,
  zonePpeRequirements,
  employees,
  faceEmbeddings,
  cameras,
  sessions,
  detections,
  violations,
  notifications,
} from './schema/index.js';

export const departmentsRelations = relations(departments, ({ many }) => ({
  zones: many(zones),
  employees: many(employees),
}));

export const zonesRelations = relations(zones, ({ one, many }) => ({
  department: one(departments, {
    fields: [zones.department_id],
    references: [departments.id],
  }),
  cameras: many(cameras),
  ppeRequirements: many(zonePpeRequirements),
  employees: many(employees),
  violations: many(violations),
}));

export const ppeItemsRelations = relations(ppeItems, ({ many }) => ({
  zoneRequirements: many(zonePpeRequirements),
  violations: many(violations),
}));

export const zonePpeRequirementsRelations = relations(zonePpeRequirements, ({ one }) => ({
  zone: one(zones, {
    fields: [zonePpeRequirements.zone_id],
    references: [zones.id],
  }),
  ppeItem: one(ppeItems, {
    fields: [zonePpeRequirements.ppe_item_id],
    references: [ppeItems.id],
  }),
}));

export const employeesRelations = relations(employees, ({ one, many }) => ({
  department: one(departments, {
    fields: [employees.department_id],
    references: [departments.id],
  }),
  zone: one(zones, {
    fields: [employees.zone_id],
    references: [zones.id],
  }),
  supervisor: one(employees, {
    fields: [employees.supervisor_id],
    references: [employees.id],
    relationName: 'supervisor_subordinates',
  }),
  subordinates: many(employees, {
    relationName: 'supervisor_subordinates',
  }),
  faceEmbeddings: many(faceEmbeddings),
  detections: many(detections),
  violations: many(violations),
}));

export const faceEmbeddingsRelations = relations(faceEmbeddings, ({ one }) => ({
  employee: one(employees, {
    fields: [faceEmbeddings.employee_id],
    references: [employees.id],
  }),
}));

export const camerasRelations = relations(cameras, ({ one, many }) => ({
  zone: one(zones, {
    fields: [cameras.zone_id],
    references: [zones.id],
  }),
  sessions: many(sessions),
}));

export const sessionsRelations = relations(sessions, ({ one, many }) => ({
  camera: one(cameras, {
    fields: [sessions.camera_id],
    references: [cameras.id],
  }),
  detections: many(detections),
}));

export const detectionsRelations = relations(detections, ({ one, many }) => ({
  session: one(sessions, {
    fields: [detections.session_id],
    references: [sessions.id],
  }),
  employee: one(employees, {
    fields: [detections.employee_id],
    references: [employees.id],
  }),
  violations: many(violations),
}));

export const violationsRelations = relations(violations, ({ one, many }) => ({
  detection: one(detections, {
    fields: [violations.detection_id],
    references: [detections.id],
  }),
  employee: one(employees, {
    fields: [violations.employee_id],
    references: [employees.id],
  }),
  zone: one(zones, {
    fields: [violations.zone_id],
    references: [zones.id],
  }),
  ppeItem: one(ppeItems, {
    fields: [violations.ppe_item_id],
    references: [ppeItems.id],
  }),
  notifications: many(notifications),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  violation: one(violations, {
    fields: [notifications.violation_id],
    references: [violations.id],
  }),
}));
