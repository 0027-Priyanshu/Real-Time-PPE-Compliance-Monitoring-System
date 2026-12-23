import { eq, desc, ilike } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { zones, NewZone } from '../../db/schema/zones.js';
import { departments } from '../../db/schema/departments.js';
import { zonePpeRequirements } from '../../db/schema/zone-ppe-requirements.js';
import { ppeItems } from '../../db/schema/ppe-items.js';

export class ZoneRepository {
  async findAll(departmentId?: string, search?: string) {
    let query = db
      .select({
        id: zones.id,
        name: zones.name,
        department_id: zones.department_id,
        department_name: departments.name,
        risk_level: zones.risk_level,
        created_at: zones.created_at,
      })
      .from(zones)
      .leftJoin(departments, eq(zones.department_id, departments.id))
      .orderBy(desc(zones.created_at));

    if (departmentId) {
      return query.where(eq(zones.department_id, departmentId));
    }
    if (search) {
      return query.where(ilike(zones.name, `%${search}%`));
    }

    return query;
  }

  async findById(id: string) {
    const result = await db
      .select({
        id: zones.id,
        name: zones.name,
        department_id: zones.department_id,
        department_name: departments.name,
        risk_level: zones.risk_level,
        created_at: zones.created_at,
      })
      .from(zones)
      .leftJoin(departments, eq(zones.department_id, departments.id))
      .where(eq(zones.id, id))
      .limit(1);

    return result[0] || null;
  }

  async getZonePpeRequirements(zoneId: string) {
    return db
      .select({
        zone_id: zonePpeRequirements.zone_id,
        ppe_item_id: zonePpeRequirements.ppe_item_id,
        mandatory: zonePpeRequirements.mandatory,
        ppe_name: ppeItems.name,
      })
      .from(zonePpeRequirements)
      .leftJoin(ppeItems, eq(zonePpeRequirements.ppe_item_id, ppeItems.id))
      .where(eq(zonePpeRequirements.zone_id, zoneId));
  }

  async create(data: NewZone) {
    const result = await db.insert(zones).values(data).returning();
    return result[0];
  }

  async update(id: string, data: Partial<NewZone>) {
    const result = await db.update(zones).set(data).where(eq(zones.id, id)).returning();
    return result[0] || null;
  }

  async delete(id: string) {
    const result = await db.delete(zones).where(eq(zones.id, id)).returning();
    return result[0] || null;
  }
}

export const zoneRepository = new ZoneRepository();
