import { eq, ilike, and, or } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { cameras, NewCamera } from '../../db/schema/cameras.js';
import { zones } from '../../db/schema/zones.js';
import { CameraQueryInput } from './camera.schema.js';

export class CameraRepository {
  async findAll(query: CameraQueryInput) {
    const conditions = [];

    if (query.zone_id) {
      conditions.push(eq(cameras.zone_id, query.zone_id));
    }

    if (query.status) {
      conditions.push(eq(cameras.status, query.status));
    }

    if (query.search) {
      conditions.push(
        or(
          ilike(cameras.name, `%${query.search}%`),
          ilike(cameras.location_notes, `%${query.search}%`),
          ilike(cameras.camera_type, `%${query.search}%`),
          ilike(cameras.ip_address, `%${query.search}%`)
        )
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    return db
      .select({
        id: cameras.id,
        name: cameras.name,
        camera_type: cameras.camera_type,
        ip_address: cameras.ip_address,
        zone_id: cameras.zone_id,
        zone_name: zones.name,
        rtsp_url: cameras.rtsp_url,
        location_notes: cameras.location_notes,
        status: cameras.status,
      })
      .from(cameras)
      .leftJoin(zones, eq(cameras.zone_id, zones.id))
      .where(whereClause);
  }

  async findById(id: string) {
    const result = await db
      .select({
        id: cameras.id,
        name: cameras.name,
        camera_type: cameras.camera_type,
        ip_address: cameras.ip_address,
        zone_id: cameras.zone_id,
        zone_name: zones.name,
        rtsp_url: cameras.rtsp_url,
        location_notes: cameras.location_notes,
        status: cameras.status,
      })
      .from(cameras)
      .leftJoin(zones, eq(cameras.zone_id, zones.id))
      .where(eq(cameras.id, id))
      .limit(1);

    return result[0] || null;
  }

  async create(data: NewCamera) {
    const result = await db.insert(cameras).values(data).returning();
    return result[0];
  }

  async update(id: string, data: Partial<NewCamera>) {
    const result = await db.update(cameras).set(data).where(eq(cameras.id, id)).returning();
    return result[0] || null;
  }

  async delete(id: string) {
    const result = await db.delete(cameras).where(eq(cameras.id, id)).returning();
    return result[0] || null;
  }
}

export const cameraRepository = new CameraRepository();
