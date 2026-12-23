import { sql, eq, desc } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { employees } from '../../db/schema/employees.js';
import { cameras } from '../../db/schema/cameras.js';
import { detections } from '../../db/schema/detections.js';
import { violations } from '../../db/schema/violations.js';
import { zones } from '../../db/schema/zones.js';
import { departments } from '../../db/schema/departments.js';
import { ppeItems } from '../../db/schema/ppe-items.js';
import { sessions } from '../../db/schema/sessions.js';

export class DashboardRepository {
  async getOverviewStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Total employees
    const [empCount] = await db.select({ count: sql<number>`count(*)::int` }).from(employees);

    // Active cameras
    const [camCount] = await db.select({ count: sql<number>`count(*)::int` }).from(cameras);
    const [onlineCamCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(cameras)
      .where(eq(cameras.status, 'Online'));

    // Today detections
    const [detectCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(detections)
      .where(sql`${detections.detected_at} >= ${today.toISOString()}`);

    // Total open violations
    const [openVioCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(violations)
      .where(eq(violations.status, 'Open'));

    // Unsafe workers today (unique detections that triggered violations)
    const [unsafeCount] = await db
      .select({ count: sql<number>`count(distinct ${violations.detection_id})::int` })
      .from(violations)
      .where(sql`${violations.created_at} >= ${today.toISOString()}`);

    const workersDetectedToday = detectCount?.count || 0;
    const unsafeWorkers = unsafeCount?.count || 0;
    const safeWorkers = Math.max(0, workersDetectedToday - unsafeWorkers);
    const compliancePercentage =
      workersDetectedToday > 0
        ? Number(((safeWorkers / workersDetectedToday) * 100).toFixed(1))
        : 100;

    return {
      totalEmployees: empCount?.count || 0,
      registeredCameras: camCount?.count || 0,
      onlineCameras: onlineCamCount?.count || 0,
      workersDetectedToday,
      safeWorkers,
      unsafeWorkers,
      openViolations: openVioCount?.count || 0,
      compliancePercentage,
    };
  }

  async getRecentViolations(limit = 5) {
    return db
      .select({
        id: violations.id,
        employeeId: employees.employee_code,
        employeeName: employees.name,
        department: departments.name,
        location: zones.name,
        missingPPE: ppeItems.name,
        severity: violations.severity,
        timestamp: violations.created_at,
        status: violations.status,
        camera: cameras.name,
        snapshot: detections.snapshot_storage_path,
      })
      .from(violations)
      .leftJoin(employees, eq(violations.employee_id, employees.id))
      .leftJoin(departments, eq(employees.department_id, departments.id))
      .leftJoin(zones, eq(violations.zone_id, zones.id))
      .leftJoin(ppeItems, eq(violations.ppe_item_id, ppeItems.id))
      .leftJoin(detections, eq(violations.detection_id, detections.id))
      .leftJoin(sessions, eq(detections.session_id, sessions.id))
      .leftJoin(cameras, eq(sessions.camera_id, cameras.id))
      .orderBy(desc(violations.created_at))
      .limit(limit);
  }

  async getCameraStatusList(limit = 10) {
    return db
      .select({
        id: cameras.id,
        name: cameras.name,
        location: zones.name,
        status: cameras.status,
        locationNotes: cameras.location_notes,
      })
      .from(cameras)
      .leftJoin(zones, eq(cameras.zone_id, zones.id))
      .limit(limit);
  }

  async getViolationTrends() {
    // Top missing PPE counts in past 30 days
    return db
      .select({
        ppeName: ppeItems.name,
        count: sql<number>`count(*)::int`,
      })
      .from(violations)
      .leftJoin(ppeItems, eq(violations.ppe_item_id, ppeItems.id))
      .groupBy(ppeItems.name)
      .orderBy(sql`count(*) desc`);
  }

  async getZoneComplianceStats() {
    return db
      .select({
        zoneId: zones.id,
        zoneName: zones.name,
        riskLevel: zones.risk_level,
        departmentName: departments.name,
        totalViolations: sql<number>`count(${violations.id})::int`,
      })
      .from(zones)
      .leftJoin(departments, eq(zones.department_id, departments.id))
      .leftJoin(violations, eq(zones.id, violations.zone_id))
      .groupBy(zones.id, zones.name, zones.risk_level, departments.name);
  }
}

export const dashboardRepository = new DashboardRepository();
