import { eq, desc, ilike, or, and, sql } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { employees, NewEmployee } from '../../db/schema/employees.js';
import { departments } from '../../db/schema/departments.js';
import { zones } from '../../db/schema/zones.js';
import { faceEmbeddings } from '../../db/schema/face-embeddings.js';
import { EmployeeQueryInput } from './employee.schema.js';
import { getPaginationOffset, buildPaginationMeta } from '../../utils/pagination.js';

export class EmployeeRepository {
  async findPaginated(query: EmployeeQueryInput) {
    const { page, limit, search, department_id, zone_id, status } = query;
    const offset = getPaginationOffset(page, limit);

    const conditions = [];

    if (search) {
      conditions.push(
        or(
          ilike(employees.name, `%${search}%`),
          ilike(employees.employee_code, `%${search}%`),
          ilike(employees.email, `%${search}%`),
          ilike(employees.phone, `%${search}%`),
          ilike(employees.designation, `%${search}%`),
          ilike(employees.department_name, `%${search}%`)
        )
      );
    }

    if (department_id) {
      conditions.push(eq(employees.department_id, department_id));
    }

    if (zone_id) {
      conditions.push(eq(employees.zone_id, zone_id));
    }

    if (status) {
      conditions.push(eq(employees.status, status));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    // Count query
    const countResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(employees)
      .where(whereClause);

    const total = countResult[0]?.count || 0;

    // Data query with joins
    const items = await db
      .select({
        id: employees.id,
        employee_code: employees.employee_code,
        name: employees.name,
        designation: employees.designation,
        department_name: sql<string>`COALESCE(${departments.name}, ${employees.department_name}, 'General')`,
        joining_date: employees.joining_date,
        email: employees.email,
        phone: employees.phone,
        whatsapp_opt_in: employees.whatsapp_opt_in,
        rfid_badge_id: employees.rfid_badge_id,
        department_id: employees.department_id,
        zone_id: employees.zone_id,
        zone_name: zones.name,
        supervisor_id: employees.supervisor_id,
        photo_storage_path: employees.photo_storage_path,
        status: employees.status,
        created_at: employees.created_at,
        updated_at: employees.updated_at,
      })
      .from(employees)
      .leftJoin(departments, eq(employees.department_id, departments.id))
      .leftJoin(zones, eq(employees.zone_id, zones.id))
      .where(whereClause)
      .orderBy(desc(employees.created_at))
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
        id: employees.id,
        employee_code: employees.employee_code,
        name: employees.name,
        designation: employees.designation,
        department_name: sql<string>`COALESCE(${departments.name}, ${employees.department_name}, 'General')`,
        joining_date: employees.joining_date,
        email: employees.email,
        phone: employees.phone,
        whatsapp_opt_in: employees.whatsapp_opt_in,
        rfid_badge_id: employees.rfid_badge_id,
        department_id: employees.department_id,
        zone_id: employees.zone_id,
        zone_name: zones.name,
        supervisor_id: employees.supervisor_id,
        photo_storage_path: employees.photo_storage_path,
        status: employees.status,
        created_at: employees.created_at,
        updated_at: employees.updated_at,
      })
      .from(employees)
      .leftJoin(departments, eq(employees.department_id, departments.id))
      .leftJoin(zones, eq(employees.zone_id, zones.id))
      .where(eq(employees.id, id))
      .limit(1);

    if (!result[0]) return null;

    // Check if face embedding exists
    const faceResult = await db
      .select({ id: faceEmbeddings.id })
      .from(faceEmbeddings)
      .where(eq(faceEmbeddings.employee_id, id))
      .limit(1);

    return {
      ...result[0],
      hasFaceRegistered: faceResult.length > 0,
    };
  }

  async findByCode(code: string) {
    const result = await db.select().from(employees).where(eq(employees.employee_code, code)).limit(1);
    return result[0] || null;
  }

  async create(data: NewEmployee) {
    const result = await db.insert(employees).values(data).returning();
    return result[0];
  }

  async update(id: string, data: Partial<NewEmployee>) {
    const result = await db
      .update(employees)
      .set({ ...data, updated_at: new Date() })
      .where(eq(employees.id, id))
      .returning();
    return result[0] || null;
  }

  async delete(id: string) {
    const result = await db.delete(employees).where(eq(employees.id, id)).returning();
    return result[0] || null;
  }
}

export const employeeRepository = new EmployeeRepository();
