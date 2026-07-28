/**
 * API-local enums that don't belong in the shared @diagnostics/types package
 * because they're purely implementation details of this service.
 */
export enum SortOrder {
  ASC = 'asc',
  DESC = 'desc',
}

// Re-export the shared domain enums so backend modules can import everything
// enum-related from one place (`../common/enums`) without reaching into the
// workspace package directly in every file.
export {
  Role,
  MembershipStatus,
  SessionStatus,
  TestStatus,
  TestExecutionMode,
  HardwareTestKey,
  ButtonKey,
  SensorKey,
  ConnectivityKey,
  ImagePose,
  DefectType,
  DefectSeverity,
  GradingLevel,
  InspectionStatus,
  ReviewStatus,
  ModelStage,
  RetrainingJobStatus,
  ReportStatus,
  AuditAction,
} from '@diagnostics/types';
