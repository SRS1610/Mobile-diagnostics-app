import { DefectSeverity, GradingLevel } from '@prisma/client';

/**
 * Pure, deterministic grading rules. No I/O, no Prisma — this is the one
 * place cosmetic-grading policy lives, so it stays auditable and unit
 * testable in isolation from the persistence/orchestration layers.
 */

export interface GradableDefect {
  severity: DefectSeverity;
  /** Per-detection confidence, 0-1. Dismissed-by-reviewer detections should be filtered out before calling in. */
  confidence: number;
}

const SEVERITY_WEIGHT: Record<DefectSeverity, number> = {
  MINOR: 1,
  MODERATE: 3,
  SEVERE: 7,
  CRITICAL: 15,
};

/** Cumulative-score thresholds below which a grade still applies. */
const GRADE_SCORE_THRESHOLDS: Array<{ maxScore: number; grade: GradingLevel }> = [
  { maxScore: 0, grade: GradingLevel.GRADE_A },
  { maxScore: 3, grade: GradingLevel.GRADE_B },
  { maxScore: 10, grade: GradingLevel.GRADE_C },
  { maxScore: 20, grade: GradingLevel.GRADE_D },
];

/**
 * Aggregates defect type/severity/confidence into a single suggested grade.
 * A single CRITICAL-severity defect always forces BROKEN regardless of
 * score, since e.g. a shattered screen or structural housing damage isn't
 * something a weighted average should be able to "average out".
 */
export function computeSuggestedGrade(defects: GradableDefect[]): GradingLevel {
  if (defects.some((d) => d.severity === DefectSeverity.CRITICAL)) {
    return GradingLevel.BROKEN;
  }

  const score = defects.reduce((sum, defect) => sum + SEVERITY_WEIGHT[defect.severity], 0);
  const matched = GRADE_SCORE_THRESHOLDS.find((tier) => score <= tier.maxScore);
  return matched?.grade ?? GradingLevel.BROKEN;
}

/**
 * A prediction requires human review when overall confidence falls below
 * the organization's configured threshold — the one place "AI assists,
 * humans decide" is enforced for low-confidence outcomes.
 */
export function requiresHumanReview(overallConfidence: number, reviewThreshold: number): boolean {
  return overallConfidence < reviewThreshold;
}

export interface GradingEvaluation {
  suggestedGrade: GradingLevel;
  requiresReview: boolean;
}

export function evaluateGrading(
  defects: GradableDefect[],
  overallConfidence: number,
  reviewThreshold: number,
): GradingEvaluation {
  return {
    suggestedGrade: computeSuggestedGrade(defects),
    requiresReview: requiresHumanReview(overallConfidence, reviewThreshold),
  };
}
