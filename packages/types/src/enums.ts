/**
 * Canonical enums for the platform. These are the source of truth — the
 * Prisma schema (apps/api/prisma/schema.prisma) mirrors these string values
 * exactly so DB enums, API contracts, and client code never drift.
 */

/** Platform-wide user role. Roles are assigned per-membership (tenant-scoped). */
export enum Role {
  SUPER_ADMIN = 'SUPER_ADMIN', // cross-tenant platform operator
  ORG_ADMIN = 'ORG_ADMIN', // manages a single organization
  REVIEWER = 'REVIEWER', // reviews/overrides AI cosmetic grading
  TECHNICIAN = 'TECHNICIAN', // runs diagnostics + capture in the field
  VIEWER = 'VIEWER', // read-only access (reports, dashboards)
}

export enum MembershipStatus {
  INVITED = 'INVITED',
  ACTIVE = 'ACTIVE',
  SUSPENDED = 'SUSPENDED',
}

/** Lifecycle of a single device diagnostic session. */
export enum SessionStatus {
  DRAFT = 'DRAFT',
  HARDWARE_TESTING = 'HARDWARE_TESTING',
  COSMETIC_CAPTURE = 'COSMETIC_CAPTURE',
  PENDING_REVIEW = 'PENDING_REVIEW',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

/** Generic result status shared by hardware/button/sensor/connectivity tests. */
export enum TestStatus {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  PASSED = 'PASSED',
  FAILED = 'FAILED',
  SKIPPED = 'SKIPPED',
  UNSUPPORTED = 'UNSUPPORTED',
}

/** How a test result was produced — matters for auditability and trust. */
export enum TestExecutionMode {
  AUTOMATED = 'AUTOMATED', // determined programmatically by the device/OS API
  MANUAL = 'MANUAL', // technician visually/physically confirms pass or fail
  HYBRID = 'HYBRID', // automated signal + required operator confirmation
}

/** Hardware subsystems covered by apps/mobile hardware-test adapters. */
export enum HardwareTestKey {
  SCREEN_DISPLAY = 'SCREEN_DISPLAY',
  TOUCHSCREEN_DIGITIZER = 'TOUCHSCREEN_DIGITIZER',
  FRONT_CAMERA = 'FRONT_CAMERA',
  REAR_CAMERA = 'REAR_CAMERA',
  SPEAKER = 'SPEAKER',
  MICROPHONE = 'MICROPHONE',
  VIBRATION_MOTOR = 'VIBRATION_MOTOR',
  BATTERY_HEALTH = 'BATTERY_HEALTH',
  CHARGING_PORT = 'CHARGING_PORT',
  FINGERPRINT_SENSOR = 'FINGERPRINT_SENSOR',
  FACE_UNLOCK = 'FACE_UNLOCK',
}

/** Physical buttons exercised by the guided button-test flow. */
export enum ButtonKey {
  POWER = 'POWER',
  VOLUME_UP = 'VOLUME_UP',
  VOLUME_DOWN = 'VOLUME_DOWN',
  HOME = 'HOME',
  MUTE_SWITCH = 'MUTE_SWITCH',
  CAMERA_SHUTTER = 'CAMERA_SHUTTER',
}

/** Onboard sensors validated by the sensor-test flow. */
export enum SensorKey {
  ACCELEROMETER = 'ACCELEROMETER',
  GYROSCOPE = 'GYROSCOPE',
  PROXIMITY = 'PROXIMITY',
  AMBIENT_LIGHT = 'AMBIENT_LIGHT',
  MAGNETOMETER = 'MAGNETOMETER',
  BAROMETER = 'BAROMETER',
}

/** Radios/interfaces validated by the connectivity-test flow. */
export enum ConnectivityKey {
  WIFI = 'WIFI',
  BLUETOOTH = 'BLUETOOTH',
  CELLULAR = 'CELLULAR',
  NFC = 'NFC',
  GPS = 'GPS',
  USB = 'USB',
}

/** Required camera angles/poses for a complete cosmetic capture set. */
export enum ImagePose {
  FRONT = 'FRONT',
  BACK = 'BACK',
  TOP_EDGE = 'TOP_EDGE',
  BOTTOM_EDGE = 'BOTTOM_EDGE',
  LEFT_EDGE = 'LEFT_EDGE',
  RIGHT_EDGE = 'RIGHT_EDGE',
  SCREEN_CLOSEUP = 'SCREEN_CLOSEUP',
  CAMERA_MODULE_CLOSEUP = 'CAMERA_MODULE_CLOSEUP',
  PORTS_CLOSEUP = 'PORTS_CLOSEUP',
}

/** Cosmetic defect taxonomy detected by the CV service. */
export enum DefectType {
  CRACK = 'CRACK',
  SCRATCH = 'SCRATCH',
  DENT = 'DENT',
  CHIP = 'CHIP',
  PAINT_WEAR = 'PAINT_WEAR',
  DISCOLORATION = 'DISCOLORATION',
  HOUSING_DAMAGE = 'HOUSING_DAMAGE',
  SCREEN_BURN_IN = 'SCREEN_BURN_IN',
  DEAD_PIXEL = 'DEAD_PIXEL',
  CORROSION = 'CORROSION',
  OTHER = 'OTHER',
}

export enum DefectSeverity {
  MINOR = 'MINOR',
  MODERATE = 'MODERATE',
  SEVERE = 'SEVERE',
  CRITICAL = 'CRITICAL',
}

/** Final cosmetic grade, refurb-industry style scale. */
export enum GradingLevel {
  GRADE_A = 'GRADE_A', // like-new, no visible defects
  GRADE_B = 'GRADE_B', // light wear, minor scratches
  GRADE_C = 'GRADE_C', // visible wear, moderate defects
  GRADE_D = 'GRADE_D', // heavy wear, severe defects
  BROKEN = 'BROKEN', // structural/functional damage
}

export enum InspectionStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  NEEDS_REVIEW = 'NEEDS_REVIEW',
}

export enum ReviewStatus {
  PENDING = 'PENDING',
  IN_REVIEW = 'IN_REVIEW',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  OVERRIDDEN = 'OVERRIDDEN',
}

/** Lifecycle stage of a deployed CV model version. */
export enum ModelStage {
  TRAINING = 'TRAINING',
  STAGING = 'STAGING',
  CANARY = 'CANARY',
  PRODUCTION = 'PRODUCTION',
  DEPRECATED = 'DEPRECATED',
  ARCHIVED = 'ARCHIVED',
}

export enum RetrainingJobStatus {
  QUEUED = 'QUEUED',
  RUNNING = 'RUNNING',
  SUCCEEDED = 'SUCCEEDED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

export enum ReportStatus {
  DRAFT = 'DRAFT',
  FINALIZED = 'FINALIZED',
  ARCHIVED = 'ARCHIVED',
}

export enum AuditAction {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
  GRADE_OVERRIDE = 'GRADE_OVERRIDE',
  REVIEW_APPROVE = 'REVIEW_APPROVE',
  REVIEW_REJECT = 'REVIEW_REJECT',
  REPORT_FINALIZE = 'REPORT_FINALIZE',
  MODEL_PROMOTE = 'MODEL_PROMOTE',
  RETRAINING_TRIGGER = 'RETRAINING_TRIGGER',
}
