import type { AuditAction, GradingLevel, ReportStatus, SessionStatus } from './enums';
import type { TenantScopedEntity } from './organization';

/** The finalized, shareable output of a completed diagnostic session. */
export interface Report extends TenantScopedEntity {
  sessionId: string;
  status: ReportStatus;
  /** Denormalized snapshot so a finalized report never changes even if
   * upstream test/grading records are later amended. */
  summary: ReportSummary;
  finalizedByMembershipId: string | null;
  finalizedAt: string | null;
  pdfUrl: string | null;
}

export interface ReportSummary {
  sessionId: string;
  sessionStatus: SessionStatus;
  device: {
    manufacturer: string;
    modelName: string;
    serialNumber: string | null;
    imei: string | null;
  };
  hardware: {
    totalTests: number;
    passedTests: number;
    failedTests: number;
  };
  buttons: {
    totalTests: number;
    passedTests: number;
    failedTests: number;
  };
  sensorsAndConnectivity: {
    totalTests: number;
    passedTests: number;
    failedTests: number;
  };
  cosmetic: {
    finalGrade: GradingLevel;
    aiSuggestedGrade: GradingLevel;
    aiConfidence: number;
    wasOverridden: boolean;
    defectCounts: Partial<Record<string, number>>;
  } | null;
  generatedAt: string;
}

/** Immutable append-only record of who did what, for compliance/traceability. */
export interface AuditLog {
  id: string;
  organizationId: string | null;
  actorMembershipId: string | null;
  action: AuditAction;
  entityType: string;
  entityId: string;
  /** Structured before/after or context payload — shape varies by action. */
  metadata: Record<string, unknown>;
  createdAt: string;
}

/** A free-text note attachable to sessions, inspections, or grading results
 * during review discussion. */
export interface Comment extends TenantScopedEntity {
  entityType: 'DIAGNOSTIC_SESSION' | 'COSMETIC_INSPECTION' | 'GRADING_RESULT';
  entityId: string;
  authorMembershipId: string;
  body: string;
}
