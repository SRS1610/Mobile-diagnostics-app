import type {
  ButtonKey,
  ConnectivityKey,
  HardwareTestKey,
  SensorKey,
  SessionStatus,
  TestExecutionMode,
  TestStatus,
} from './enums';
import type { TenantScopedEntity } from './organization';

export interface DiagnosticSession extends TenantScopedEntity {
  deviceId: string;
  status: SessionStatus;
  /** Membership id of the technician who owns this session. */
  createdByMembershipId: string;
  startedAt: string | null;
  completedAt: string | null;
}

/**
 * Fields shared by every test-result submission across hardware/button/
 * sensor/connectivity modules. Concrete result types extend this with a
 * discriminating `testKey` typed to their own enum.
 */
export interface BaseTestResult extends TenantScopedEntity {
  sessionId: string;
  executionMode: TestExecutionMode;
  status: TestStatus;
  /** Arbitrary structured data captured during the test (raw sensor readings, etc). */
  metadata: Record<string, unknown>;
  /** Set when a technician had to manually confirm an automated/hybrid result. */
  operatorConfirmed: boolean | null;
  startedAt: string;
  completedAt: string | null;
}

export interface HardwareTestResult extends BaseTestResult {
  testKey: HardwareTestKey;
  /** Optional numeric reading, e.g. battery health percentage. */
  measuredValue: number | null;
}

export interface ButtonTestResult extends BaseTestResult {
  testKey: ButtonKey;
  pressCount: number;
}

export interface SensorTestResult extends BaseTestResult {
  testKey: SensorKey;
  measuredValue: number | null;
}

export interface ConnectivityTestResult extends BaseTestResult {
  testKey: ConnectivityKey;
  /** e.g. measured signal strength, negotiated link speed. */
  measuredValue: number | null;
}

/** Aggregated view used by the diagnostics-checklist screen and session detail view. */
export interface DiagnosticSessionSummary {
  session: DiagnosticSession;
  hardwareTests: HardwareTestResult[];
  buttonTests: ButtonTestResult[];
  sensorTests: SensorTestResult[];
  connectivityTests: ConnectivityTestResult[];
  totalTestCount: number;
  passedCount: number;
  failedCount: number;
  pendingCount: number;
}
