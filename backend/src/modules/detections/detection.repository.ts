import { eq, desc, and, sql } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { detections, NewDetection } from '../../db/schema/detections.js';
import { employees } from '../../db/schema/employees.js';
import { sessions } from '../../db/schema/sessions.js';
import { cameras } from '../../db/schema/cameras.js';
import { zones } from '../../db/schema/zones.js';
import { DetectionQueryInput } from './detection.schema.js';
import { getPaginationOffset, buildPaginationMeta } from '../../utils/pagination.js';

export class DetectionRepository {
  async findPaginated(query: DetectionQueryInput) {
    const { page, limit, session_id, employee_id, identification_method } = query;
    const offset = getPaginationOffset(page, limit);

    const conditions = [];
    if (session_id) conditions.push(eq(detections.session_id, session_id));
    if (employee_id) conditions.push(eq(detections.employee_id, employee_id));
    if (identification_method) conditions.push(eq(detections.identification_method, identification_method));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const countResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(detections)
      .where(whereClause);

    const total = countResult[0]?.count || 0;

    const items = await db
      .select({
        id: detections.id,
        session_id: detections.session_id,
        employee_id: detections.employee_id,
        employee_name: employees.name,
        employee_code: employees.employee_code,
        camera_id: sessions.camera_id,
        camera_name: cameras.name,
        zone_id: cameras.zone_id,
        zone_name: zones.name,
        identification_method: detections.identification_method,
        detected_at: detections.detected_at,
        snapshot_storage_path: detections.snapshot_storage_path,
        confidence: detections.confidence,
      })
      .from(detections)
      .leftJoin(employees, eq(detections.employee_id, employees.id))
      .leftJoin(sessions, eq(detections.session_id, sessions.id))
      .leftJoin(cameras, eq(sessions.camera_id, cameras.id))
      .leftJoin(zones, eq(cameras.zone_id, zones.id))
      .where(whereClause)
      .orderBy(desc(detections.detected_at))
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
        id: detections.id,
        session_id: detections.session_id,
        employee_id: detections.employee_id,
        employee_name: employees.name,
        employee_code: employees.employee_code,
        camera_id: sessions.camera_id,
        camera_name: cameras.name,
        zone_id: cameras.zone_id,
        zone_name: zones.name,
        identification_method: detections.identification_method,
        detected_at: detections.detected_at,
        snapshot_storage_path: detections.snapshot_storage_path,
        confidence: detections.confidence,
      })
      .from(detections)
      .leftJoin(employees, eq(detections.employee_id, employees.id))
      .leftJoin(sessions, eq(detections.session_id, sessions.id))
      .leftJoin(cameras, eq(sessions.camera_id, cameras.id))
      .leftJoin(zones, eq(cameras.zone_id, zones.id))
      .where(eq(detections.id, id))
      .limit(1);

    return result[0] || null;
  }

  async create(data: NewDetection) {
    const result = await db.insert(detections).values(data).returning();
    return result[0];
  }
}

export const detectionRepository = new DetectionRepository();
