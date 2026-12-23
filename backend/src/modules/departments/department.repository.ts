import { eq, desc, ilike } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { departments, NewDepartment } from '../../db/schema/departments.js';

export class DepartmentRepository {
  async findAll(search?: string) {
    if (search) {
      return db
        .select()
        .from(departments)
        .where(ilike(departments.name, `%${search}%`))
        .orderBy(desc(departments.created_at));
    }
    return db.select().from(departments).orderBy(desc(departments.created_at));
  }

  async findById(id: string) {
    const result = await db.select().from(departments).where(eq(departments.id, id)).limit(1);
    return result[0] || null;
  }

  async create(data: NewDepartment) {
    const result = await db.insert(departments).values(data).returning();
    return result[0];
  }

  async update(id: string, data: Partial<NewDepartment>) {
    const result = await db
      .update(departments)
      .set(data)
      .where(eq(departments.id, id))
      .returning();
    return result[0] || null;
  }

  async delete(id: string) {
    const result = await db.delete(departments).where(eq(departments.id, id)).returning();
    return result[0] || null;
  }
}

export const departmentRepository = new DepartmentRepository();
