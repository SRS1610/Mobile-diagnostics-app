import type {
  DefectSeverity,
  DefectType,
  GradingLevel,
  ImagePose,
  InspectionStatus,
  ModelStage,
  RetrainingJobStatus,
  ReviewStatus,
} from './enums';
import type { TenantScopedEntity } from './organization';

/** The full set of required-pose images captured for one session. */
export interface ImageCaptureSet extends TenantScopedEntity {
  sessionId: string;
  isComplete: boolean;
  requiredPoses: ImagePose[];
  capturedPoses: ImagePose[];
}

export interface CosmeticImage extends TenantScopedEntity {
  captureSetId: string;
  pose: ImagePose;
  storageKey: string;
  url: string;
  width: number;
  height: number;
  /** Populated by apps/cv-service image-quality check before inspection runs. */
  qualityScore: number | null;
  capturedAt: string;
}

/**
 * One inference run over a capture set. A session may be re-inspected (e.g.
 * after a recapture), so this is 1:N off the capture set, not 1:1.
 */
export interface CosmeticInspection extends TenantScopedEntity {
  captureSetId: string;
  status: InspectionStatus;
  modelVersionId: string;
  startedAt: string;
  completedAt: string | null;
  failureReason: string | null;
}

/** A single localized defect found on one image by the CV model. */
export interface DetectedDefect extends TenantScopedEntity {
  inspectionId: string;
  imageId: string;
  defectType: DefectType;
  severity: DefectSeverity;
  /** Model confidence for this specific detection, 0-1. */
  confidence: number;
  /** Normalized [x, y, width, height] in 0-1 image-relative coordinates. */
  boundingBox: [number, number, number, number];
  /** Set true if a reviewer marked this specific detection as a false positive. */
  dismissedByReviewer: boolean;
}

/** The AI-proposed grading outcome, prior to any human override. */
export interface AIPrediction extends TenantScopedEntity {
  inspectionId: string;
  modelVersionId: string;
  suggestedGrade: GradingLevel;
  /** Overall confidence in the suggested grade, 0-1. */
  confidence: number;
  /** Whether confidence fell below the org's review threshold. */
  requiresReview: boolean;
}

/**
 * The authoritative grading outcome for a session — always present once
 * cosmetic inspection completes, and always traceable to the AI prediction
 * plus an optional human override.
 */
export interface GradingResult extends TenantScopedEntity {
  sessionId: string;
  inspectionId: string;
  aiPredictionId: string;
  /** AI-suggested grade, copied through for convenience/history. */
  aiSuggestedGrade: GradingLevel;
  aiConfidence: number;
  /** Final grade after any reviewer override; equals aiSuggestedGrade if none. */
  finalGrade: GradingLevel;
  reviewStatus: ReviewStatus;
  wasOverridden: boolean;
  /** Membership id of the reviewer who finalized/overrode this, if any. */
  reviewedByMembershipId: string | null;
  reviewedAt: string | null;
  overrideReason: string | null;
}

export interface ModelVersion extends BaseEntityLike {
  name: string;
  version: string;
  stage: ModelStage;
  /** Free-form training metrics blob (precision/recall/mAP/etc per class). */
  metrics: Record<string, number>;
  artifactUri: string;
  promotedAt: string | null;
  createdAt: string;
}

/**
 * ModelVersion is intentionally platform-global (not tenant-scoped) since a
 * single trained model serves all organizations. Declared inline rather than
 * importing TenantScopedEntity to avoid implying an organizationId field.
 */
interface BaseEntityLike {
  id: string;
  updatedAt: string;
}

/** Structured feedback a reviewer leaves on an AI prediction, used for retraining. */
export interface ReviewerFeedback extends TenantScopedEntity {
  inspectionId: string;
  aiPredictionId: string;
  reviewedByMembershipId: string;
  /** Did the reviewer agree with the AI's suggested grade? */
  agreedWithPrediction: boolean;
  correctedGrade: GradingLevel | null;
  /** Per-defect corrections: add missed defects, remove false positives. */
  defectCorrections: DefectCorrection[];
  notes: string | null;
}

export interface DefectCorrection {
  /** Present when correcting/removing an existing detection. */
  detectedDefectId: string | null;
  action: 'CONFIRM' | 'DISMISS' | 'ADD_MISSED' | 'RECLASSIFY';
  defectType: DefectType | null;
  severity: DefectSeverity | null;
  boundingBox: [number, number, number, number] | null;
}

/** A queued/executed model retraining run, triggered from accumulated feedback. */
export interface RetrainingJob extends BaseEntityLike {
  status: RetrainingJobStatus;
  triggeredByMembershipId: string | null;
  baseModelVersionId: string;
  resultingModelVersionId: string | null;
  /** Count of ReviewerFeedback records included in this training run. */
  feedbackSampleCount: number;
  startedAt: string | null;
  completedAt: string | null;
  failureReason: string | null;
  createdAt: string;
}
