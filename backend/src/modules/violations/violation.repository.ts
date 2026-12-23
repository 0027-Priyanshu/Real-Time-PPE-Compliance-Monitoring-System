import { eq, desc, and, sql, gte, lte } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { violations, NewViolation } from '../../db/schema/violations.js';
import { employees } from '../../db/schema/employees.js';
import { departments } from '../../db/schema/departments.js';
import { zones } from '../../db/schema/zones.js';
import { ppeItems } from '../../db/schema/ppe-items.js';
import { detections } from '../../db/schema/detections.js';
import { sessions } from '../../db/schema/sessions.js';
import { cameras } from '../../db/schema/cameras.js';
import { ViolationQueryInput } from './violation.schema.js';
import { getPaginationOffset, buildPaginationMeta } from '../../utils/pagination.js';

export class ViolationRepository {
  async findPaginated(query: ViolationQueryInput) {
    const { page, limit, employee_id, zone_id, severity, status, start_date, end_date } = query;
    const offset = getPaginationOffset(page, limit);

    const conditions = [];
    if (employee_id) conditions.push(eq(violations.employee_id, employee_id));
    if (zone_id) conditions.push(eq(violations.zone_id, zone_id));
    if (severity && severity !== 'All') conditions.push(eq(violations.severity, severity));
    if (status && status !== 'All') conditions.push(eq(violations.status, status));
    if (start_date) conditions.push(gte(violations.created_at, new Date(start_date)));
    if (end_date) conditions.push(lte(violations.created_at, new Date(end_date)));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const countResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(violations)
      .where(whereClause);

    const total = countResult[0]?.count || 0;

    const items = await db
      .select({
        id: violations.id,
        detection_id: violations.detection_id,
        employee_id: violations.employee_id,
        employee_name: employees.name,
        employee_code: employees.employee_code,
        department_name: departments.name,
        zone_id: violations.zone_id,
        zone_name: zones.name,
        ppe_item_id: violations.ppe_item_id,
        ppe_name: ppeItems.name,
        severity: violations.severity,
        status: violations.status,
        snapshot_storage_path: detections.snapshot_storage_path,
        detected_at: detections.detected_at,
        camera_id: sessions.camera_id,
        camera_name: cameras.name,
        resolved_by: violations.resolved_by,
        resolved_at: violations.resolved_at,
        created_at: violations.created_at,
      })
      .from(violations)
      .leftJoin(employees, eq(violations.employee_id, employees.id))
      .leftJoin(departments, eq(employees.department_id, departments.id))
      .leftJoin(zones, eq(violations.zone_id, zones.id))
      .leftJoin(ppeItems, eq(violations.ppe_item_id, ppeItems.id))
      .leftJoin(detections, eq(violations.detection_id, detections.id))
      .leftJoin(sessions, eq(detections.session_id, sessions.id))
      .leftJoin(cameras, eq(sessions.camera_id, cameras.id))
      .where(whereClause)
      .orderBy(desc(violations.created_at))
      .limit(limit)
      .offset(offset);

    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  }

  async findById(id: string) {
    const result = await db
      .select({
        id: violations.id,
        detection_id: violations.detection_id,
        employee_id: violations.employee_id,
        employee_name: employees.name,
        employee_code: employees.employee_code,
        department_name: departments.name,
        zone_id: violations.zone_id,
        zone_name: zones.name,
        ppe_item_id: violations.ppe_item_id,
        ppe_name: ppeItems.name,
        severity: violations.severity,
        status: violations.status,
        snapshot_storage_path: detections.snapshot_storage_path,
        detected_at: detections.detected_at,
        camera_id: sessions.camera_id,
        camera_name: cameras.name,
        resolved_by: violations.resolved_by,
        resolved_at: violations.resolved_at,
        created_at: violations.created_at,
      })
      .from(violations)
      .leftJoin(employees, eq(violations.employee_id, employees.id))
      .leftJoin(departments, eq(employees.department_id, departments.id))
      .leftJoin(zones, eq(violations.zone_id, zones.id))
      .leftJoin(ppeItems, eq(violations.ppe_item_id, ppeItems.id))
      .leftJoin(detections, eq(violations.detection_id, detections.id))
      .leftJoin(sessions, eq(detections.session_id, sessions.id))
      .leftJoin(cameras, eq(sessions.camera_id, cameras.id))
      .where(eq(violations.id, id))
      .limit(1);

    return result[0] || null;
  }

  async create(data: NewViolation) {
    const result = await db.insert(violations).values(data).returning();
    return result[0];
  }

  async update(id: string, data: Partial<NewViolation>) {
    const result = await db.update(violations).set(data).where(eq(violations.id, id)).returning();
    return result[0] || null;
  }

  async delete(id: string) {
    const result = await db.delete(violations).where(eq(violations.id, id)).returning();
    return result[0] || null;
  }
}

export const violationRepository = new ViolationRepository();
