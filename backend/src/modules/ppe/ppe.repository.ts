import { eq, ilike } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { ppeItems, NewPPEItem } from '../../db/schema/ppe-items.js';
import { zonePpeRequirements } from '../../db/schema/zone-ppe-requirements.js';

export class PpeRepository {
  async findAll(search?: string) {
    if (search) {
      return db
        .select()
        .from(ppeItems)
        .where(ilike(ppeItems.name, `%${search}%`));
    }
    return db.select().from(ppeItems);
  }

  async findById(id: string) {
    const result = await db.select().from(ppeItems).where(eq(ppeItems.id, id)).limit(1);
    return result[0] || null;
  }

  async create(data: NewPPEItem) {
    const result = await db.insert(ppeItems).values(data).returning();
    return result[0];
  }

  async update(id: string, data: Partial<NewPPEItem>) {
    const result = await db.update(ppeItems).set(data).where(eq(ppeItems.id, id)).returning();
    return result[0] || null;
  }

  async delete(id: string) {
    const result = await db.delete(ppeItems).where(eq(ppeItems.id, id)).returning();
    return result[0] || null;
  }

  async setZoneRequirements(
    zoneId: string,
    requirements: { ppe_item_id: string; mandatory: boolean }[]
  ) {
    // Delete existing requirements for this zone
    await db.delete(zonePpeRequirements).where(eq(zonePpeRequirements.zone_id, zoneId));

    if (requirements.length === 0) {
      return [];
    }

    // Insert new requirements
    const values = requirements.map((req) => ({
      zone_id: zoneId,
      ppe_item_id: req.ppe_item_id,
      mandatory: req.mandatory,
    }));

    return db.insert(zonePpeRequirements).values(values).returning();
  }
}

export const ppeRepository = new PpeRepository();
