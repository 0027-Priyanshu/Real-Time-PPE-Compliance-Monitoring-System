import { eq, desc, and, sql } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { sessions, NewSession } from '../../db/schema/sessions.js';
import { cameras } from '../../db/schema/cameras.js';
import { zones } from '../../db/schema/zones.js';
import { SessionQueryInput } from './session.schema.js';
import { getPaginationOffset, buildPaginationMeta } from '../../utils/pagination.js';

export class SessionRepository {
  async findPaginated(query: SessionQueryInput) {
    const { page, limit, camera_id, status } = query;
    const offset = getPaginationOffset(page, limit);

    const conditions = [];
    if (camera_id) conditions.push(eq(sessions.camera_id, camera_id));
    if (status) conditions.push(eq(sessions.status, status));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const countResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(sessions)
      .where(whereClause);

    const total = countResult[0]?.count || 0;

    const items = await db
      .select({
        id: sessions.id,
        camera_id: sessions.camera_id,
        camera_name: cameras.name,
        zone_id: cameras.zone_id,
        zone_name: zones.name,
        mode: sessions.mode,
        frame_interval_seconds: sessions.frame_interval_seconds,
        start_time: sessions.start_time,
        end_time: sessions.end_time,
        status: sessions.status,
        created_by: sessions.created_by,
        created_at: sessions.created_at,
      })
      .from(sessions)
      .leftJoin(cameras, eq(sessions.camera_id, cameras.id))
      .leftJoin(zones, eq(cameras.zone_id, zones.id))
      .where(whereClause)
      .orderBy(desc(sessions.created_at))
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
        id: sessions.id,
        camera_id: sessions.camera_id,
        camera_name: cameras.name,
        zone_id: cameras.zone_id,
        zone_name: zones.name,
        mode: sessions.mode,
        frame_interval_seconds: sessions.frame_interval_seconds,
        start_time: sessions.start_time,
        end_time: sessions.end_time,
        status: sessions.status,
        created_by: sessions.created_by,
        created_at: sessions.created_at,
      })
      .from(sessions)
      .leftJoin(cameras, eq(sessions.camera_id, cameras.id))
      .leftJoin(zones, eq(cameras.zone_id, zones.id))
      .where(eq(sessions.id, id))
      .limit(1);

    return result[0] || null;
  }

  async create(data: NewSession) {
    const result = await db.insert(sessions).values(data).returning();
    return result[0];
  }

  async update(id: string, data: Partial<NewSession>) {
    const result = await db.update(sessions).set(data).where(eq(sessions.id, id)).returning();
    return result[0] || null;
  }
}

export const sessionRepository = new SessionRepository();
