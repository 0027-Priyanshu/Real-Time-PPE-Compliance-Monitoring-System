import { desc } from 'drizzle-orm';
import { detectionRepository } from './detection.repository.js';
import { sessionRepository } from '../sessions/session.repository.js';
import { zoneRepository } from '../zones/zone.repository.js';
import { violationRepository } from '../violations/violation.repository.js';
import { notificationRepository } from '../notifications/notification.repository.js';
import { CreateDetectionInput, DetectionQueryInput } from './detection.schema.js';
import { NotFoundError } from '../../utils/errors.js';
import { logger } from '../../utils/logger.js';
import { db } from '../../db/index.js';
import { employees } from '../../db/schema/employees.js';
import { sessions } from '../../db/schema/sessions.js';
import { cameras } from '../../db/schema/cameras.js';
import { zones } from '../../db/schema/zones.js';
import { departments } from '../../db/schema/departments.js';
import { ppeItems } from '../../db/schema/ppe-items.js';

export class DetectionService {
  async getDetections(query: DetectionQueryInput) {
    return detectionRepository.findPaginated(query);
  }

  async getDetectionById(id: string) {
    const detection = await detectionRepository.findById(id);
    if (!detection) throw new NotFoundError(`Detection event with ID ${id}`);
    return detection;
  }

  async createDetection(input: CreateDetectionInput) {
    // 1. Resolve session with fallback for ad-hoc / preview monitoring
    let session = null;
    try {
      if (input.session_id && input.session_id !== 'live-monitoring') {
        session = await sessionRepository.findById(input.session_id);
      }
    } catch {
      // invalid UUID
    }

    if (!session) {
      const recent = await db.select().from(sessions).orderBy(desc(sessions.created_at)).limit(1);
      if (recent[0]) {
        session = await sessionRepository.findById(recent[0].id);
      }
    }

    if (!session) {
      let firstCam = await db.select().from(cameras).limit(1);
      if (!firstCam[0]) {
        let dept = (await db.select().from(departments).limit(1))[0];
        if (!dept) {
          const [newDept] = await db.insert(departments).values({ name: 'Plant Operations' }).returning();
          dept = newDept;
        }
        let zone = (await db.select().from(zones).limit(1))[0];
        if (!zone) {
          const [newZone] = await db.insert(zones).values({ name: 'Plant Zone 01', department_id: dept.id, risk_level: 'High' }).returning();
          zone = newZone;
        }
        const [newCam] = await db.insert(cameras).values({
          name: 'Primary Camera Feed',
          camera_type: 'Webcam',
          ip_address: '0',
          zone_id: zone.id,
          status: 'Online',
        }).returning();
        firstCam = [newCam];
      }

      const newSess = await sessionRepository.create({
        camera_id: firstCam[0].id,
        mode: 'live',
        status: 'running',
        start_time: new Date()
      });
      session = await sessionRepository.findById(newSess.id);
    }

    const effectiveSessionId = session?.id;

    // 2. Resolve Zone & Employee for Violation Creation
    let zoneId = session?.zone_id;
    if (!zoneId) {
      const firstZone = await db.select({ id: zones.id }).from(zones).limit(1);
      if (firstZone[0]) {
        zoneId = firstZone[0].id;
      } else {
        let dept = (await db.select().from(departments).limit(1))[0];
        if (!dept) {
          const [newDept] = await db.insert(departments).values({ name: 'Plant Operations' }).returning();
          dept = newDept;
        }
        const [newZone] = await db.insert(zones).values({ name: 'Plant Zone 01', department_id: dept.id, risk_level: 'High' }).returning();
        zoneId = newZone.id;
      }
    }

    let targetEmployeeId = input.employee_id;
    if (!targetEmployeeId) {
      const fallbackEmp = await db.select({ id: employees.id }).from(employees).limit(1);
      if (fallbackEmp[0]) {
        targetEmployeeId = fallbackEmp[0].id;
      } else {
        let dept = (await db.select().from(departments).limit(1))[0];
        if (!dept) {
          const [newDept] = await db.insert(departments).values({ name: 'Plant Operations' }).returning();
          dept = newDept;
        }
        const [newWorker] = await db.insert(employees).values({
          employee_code: 'WORKER-001',
          name: 'Worker',
          department_id: dept.id,
          designation: 'Floor Worker',
          status: 'Active',
        }).returning();
        targetEmployeeId = newWorker.id;
      }
    }

    // 3. Insert detection record
    const detection = await detectionRepository.create({
      session_id: effectiveSessionId!,
      employee_id: targetEmployeeId || null,
      identification_method: input.identification_method,
      detected_at: input.detected_at || new Date(),
      snapshot_storage_path: input.snapshot_storage_path || null,
      confidence: input.confidence || null,
    });

    const result: {
      detection: typeof detection;
      complianceStatus: 'SAFE' | 'UNSAFE' | 'UNEVALUATED';
      missingPpe?: string[];
      violationsCreated?: number;
    } = {
      detection,
      complianceStatus: 'UNEVALUATED',
    };

    // 4. Automated Compliance Check / Violation Creation
    const directMissing = input.missing_ppe_items && input.missing_ppe_items.length > 0 ? input.missing_ppe_items : [];

    let missingNames: string[] = directMissing;

    if (missingNames.length === 0 && input.detected_ppe_items && zoneId) {
      const zoneRequirements = await zoneRepository.getZonePpeRequirements(zoneId);
      const mandatoryRequirements = zoneRequirements.filter((r) => r.mandatory && r.ppe_name);
      const detectedLower = input.detected_ppe_items.map((i) => i.toLowerCase().trim());
      const missingItems = mandatoryRequirements.filter(
        (req) => !detectedLower.some((d) => d.includes(req.ppe_name!.toLowerCase()) || req.ppe_name!.toLowerCase().includes(d))
      );
      missingNames = missingItems.map((m) => m.ppe_name as string);
    }

    if (missingNames.length > 0 && targetEmployeeId && zoneId) {
      result.complianceStatus = 'UNSAFE';
      result.missingPpe = missingNames;

      let allPpe = await db.select().from(ppeItems);
      if (!allPpe || allPpe.length === 0) {
        const defaultItems = [
          { name: 'Hardhat', category: 'Head' },
          { name: 'High-Vis Vest', category: 'Torso' },
          { name: 'Safety Goggles', category: 'Face' },
          { name: 'Protective Gloves', category: 'Hands' },
          { name: 'Safety Boots', category: 'Feet' },
          { name: 'Mask', category: 'Face' },
        ];
        for (const item of defaultItems) {
          try {
            await db.insert(ppeItems).values(item);
          } catch {
            // ignore
          }
        }
        allPpe = await db.select().from(ppeItems);
      }

      let createdCount = 0;

      for (const mName of missingNames) {
        const matchedPpe = allPpe.find((p) =>
          p.name.toLowerCase().includes(mName.toLowerCase()) || mName.toLowerCase().includes(p.name.toLowerCase())
        ) || allPpe[0];

        if (matchedPpe) {
          const violation = await violationRepository.create({
            detection_id: detection.id,
            employee_id: targetEmployeeId,
            zone_id: zoneId,
            ppe_item_id: matchedPpe.id,
            severity: 'High',
            status: 'Open',
          });

          await notificationRepository.create({
            violation_id: violation.id,
            recipient_type: 'admin',
            channel: 'dashboard',
            status: 'pending',
          });

          createdCount++;
        }
      }

      result.violationsCreated = createdCount;
      logger.info(
        { detectionId: detection.id, missing: result.missingPpe, employeeId: targetEmployeeId, createdCount },
        'Automated safety violation recorded and broadcasted to dashboard'
      );
    } else if (input.detected_ppe_items && input.detected_ppe_items.length > 0) {
      result.complianceStatus = 'SAFE';
    }

    return result;
  }
}

export const detectionService = new DetectionService();
