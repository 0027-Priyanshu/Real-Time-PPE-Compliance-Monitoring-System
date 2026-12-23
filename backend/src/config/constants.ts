export const SYSTEM_ROLE = {
  ADMIN: 'ADMIN',
} as const;

export const EMPLOYEE_STATUS = {
  ACTIVE: 'Active',
  ON_LEAVE: 'On Leave',
  INACTIVE: 'Inactive',
} as const;

export const CAMERA_STATUS = {
  ONLINE: 'Online',
  MAINTENANCE: 'Maintenance',
  OFFLINE: 'Offline',
} as const;

export const SESSION_STATUS = {
  RUNNING: 'running',
  STOPPED: 'stopped',
  ERROR: 'error',
} as const;

export const VIOLATION_SEVERITY = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
} as const;

export const VIOLATION_STATUS = {
  OPEN: 'Open',
  PENDING: 'Pending',
  RESOLVED: 'Resolved',
} as const;

export const NOTIFICATION_CHANNEL = {
  DASHBOARD: 'dashboard',
  WHATSAPP: 'whatsapp',
  SMS: 'sms',
  EMAIL: 'email',
} as const;

export const NOTIFICATION_STATUS = {
  PENDING: 'pending',
  SENT: 'sent',
  FAILED: 'failed',
  READ: 'read',
} as const;

export const IDENTIFICATION_METHOD = {
  FACE: 'face',
  RFID: 'rfid',
  UNKNOWN: 'unknown',
} as const;

export const RISK_LEVEL = {
  LOW: 'Low',
  MODERATE: 'Moderate',
  HIGH: 'High',
} as const;
