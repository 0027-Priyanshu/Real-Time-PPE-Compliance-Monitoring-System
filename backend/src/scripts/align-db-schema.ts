import { pool } from '../db/index.js';

async function run() {
  console.log('🔄 Starting Database Constraints Alignment...');

  const queries = [
    // 1. Cameras: Status check constraint
    `ALTER TABLE cameras DROP CONSTRAINT IF EXISTS chk_cameras_status;`,
    `ALTER TABLE cameras ADD CONSTRAINT chk_cameras_status 
      CHECK (status IN ('Online', 'Maintenance', 'Offline', 'online', 'maintenance', 'offline', 'active', 'inactive', 'Active', 'Inactive'));`,

    // 2. Employees: Status check constraint
    `ALTER TABLE employees DROP CONSTRAINT IF EXISTS chk_employees_status;`,
    `ALTER TABLE employees ADD CONSTRAINT chk_employees_status 
      CHECK (status IN ('Active', 'On Leave', 'Inactive', 'active', 'on leave', 'on_leave', 'inactive'));`,

    // 3. Violations: Severity check constraint
    `ALTER TABLE violations DROP CONSTRAINT IF EXISTS chk_violations_severity;`,
    `ALTER TABLE violations ADD CONSTRAINT chk_violations_severity 
      CHECK (severity IN ('Low', 'Medium', 'High', 'Critical', 'low', 'medium', 'high', 'critical'));`,

    // 4. Violations: Status check constraint
    `ALTER TABLE violations DROP CONSTRAINT IF EXISTS chk_violations_status;`,
    `ALTER TABLE violations ADD CONSTRAINT chk_violations_status 
      CHECK (status IN ('Open', 'Pending', 'Resolved', 'Acknowledged', 'open', 'pending', 'resolved', 'acknowledged'));`,

    // 5. Sessions: Status check constraint
    `ALTER TABLE sessions DROP CONSTRAINT IF EXISTS chk_sessions_status;`,
    `ALTER TABLE sessions ADD CONSTRAINT chk_sessions_status 
      CHECK (status IN ('running', 'stopped', 'error', 'completed', 'failed', 'Running', 'Stopped', 'Error', 'Completed', 'Failed'));`,

    // 6. Sessions: Mode check constraint
    `ALTER TABLE sessions DROP CONSTRAINT IF EXISTS chk_sessions_mode;`,
    `ALTER TABLE sessions ADD CONSTRAINT chk_sessions_mode 
      CHECK (mode IN ('live', 'stream', 'interval', 'Live', 'Stream', 'Interval'));`,

    // 7. Sessions: Frame interval check constraint
    `ALTER TABLE sessions DROP CONSTRAINT IF EXISTS chk_sessions_frame_interval;`,

    // 8. Zones: Risk Level check constraint
    `ALTER TABLE zones DROP CONSTRAINT IF EXISTS chk_zones_risk_level;`,
    `ALTER TABLE zones ADD CONSTRAINT chk_zones_risk_level 
      CHECK (risk_level IN ('Low', 'Moderate', 'Medium', 'High', 'low', 'moderate', 'medium', 'high'));`,

    // 9. Detections: Identification Method check constraint
    `ALTER TABLE detections DROP CONSTRAINT IF EXISTS chk_detections_identification_method;`,
    `ALTER TABLE detections ADD CONSTRAINT chk_detections_identification_method 
      CHECK (identification_method IN ('face', 'rfid', 'rfid_fallback', 'unknown', 'Face', 'RFID', 'Unknown'));`,

    // 10. Notifications: Channel check constraint
    `ALTER TABLE notifications DROP CONSTRAINT IF EXISTS chk_notifications_channel;`,
    `ALTER TABLE notifications ADD CONSTRAINT chk_notifications_channel 
      CHECK (channel IN ('dashboard', 'whatsapp', 'sms', 'email', 'audio_announcement', 'Dashboard', 'WhatsApp', 'SMS', 'Email'));`,

    // 11. Notifications: Recipient Type check constraint
    `ALTER TABLE notifications DROP CONSTRAINT IF EXISTS chk_notifications_recipient_type;`,
    `ALTER TABLE notifications ADD CONSTRAINT chk_notifications_recipient_type 
      CHECK (recipient_type IN ('employee', 'supervisor', 'admin', 'all', 'Employee', 'Supervisor', 'Admin', 'All'));`,
  ];

  for (const sql of queries) {
    try {
      await pool.query(sql);
      console.log(`✅ Executed: ${sql.split('\n')[0]}`);
    } catch (err: any) {
      console.error(`❌ Error running: ${sql}\n`, err.message);
    }
  }

  console.log('🎉 Database constraints successfully updated and aligned with frontend & backend!');
  await pool.end();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
