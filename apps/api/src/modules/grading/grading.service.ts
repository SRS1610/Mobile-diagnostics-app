import { Injectable, NotFoundException } from '@nestjs/common';
import { GradingLevel, ReviewStatus } from '@prisma/client';

import { PrismaService } from '../../database/prisma.service';

export interface CreateInitialGradingResultInput {
  organizationId: string;
  sessionId: string;
  inspectionId: string;
  aiPredictionId: string;
  aiSuggestedGrade: GradingLevel;
  aiConfidence: number;
  requiresReview: boolean;
}

export interface OverrideGradingInput {
  finalGrade: GradingLevel;
  overrideReason: string;
}

@Injectable()
export class GradingService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Called once an AIPrediction has been persisted (see AIPredictionsService,
   * Batch 10). High-confidence predictions are auto-approved but remain
   * fully overridable; low-confidence ones start PENDING review.
   */
  async createInitialResult(input: CreateInitialGradingResultInput) {
    return this.prisma.gradingResult.create({
      data: {
        organizationId: input.organizationId,
        sessionId: input.sessionId,
        inspectionId: input.inspectionId,
        aiPredictionId: input.aiPredictionId,
        aiSuggestedGrade: input.aiSuggestedGrade,
        aiConfidence: input.aiConfidence,
        finalGrade: input.aiSuggestedGrade,
        reviewStatus: input.requiresReview ? ReviewStatus.PENDING : ReviewStatus.APPROVED,
        wasOverridden: false,
      },
    });
  }

  async findForSession(organizationId: string, sessionId: string) {
    const result = await this.prisma.gradingResult.findFirst({
      where: { organizationId, sessionId },
    });
    if (!result) {
      throw new NotFoundException(`No grading result found for session ${sessionId}`);
    }
    return result;
  }

  async findForInspection(organizationId: string, inspectionId: string) {
    return this.prisma.gradingResult.findFirst({
      where: { organizationId, inspectionId },
    });
  }

  /** Reviewer agrees with the AI-suggested grade — records the review without changing it. */
  async approve(organizationId: string, gradingResultId: string, reviewedByMembershipId: string) {
    await this.assertBelongsToOrg(organizationId, gradingResultId);

    return this.prisma.gradingResult.update({
      where: { id: gradingResultId },
      data: {
        reviewStatus: ReviewStatus.APPROVED,
        reviewedByMembershipId,
        reviewedAt: new Date(),
      },
    });
  }

  /** Reviewer overrides the AI-suggested grade with a final human decision. */
  async override(
    organizationId: string,
    gradingResultId: string,
    reviewedByMembershipId: string,
    input: OverrideGradingInput,
  ) {
    await this.assertBelongsToOrg(organizationId, gradingResultId);

    return this.prisma.gradingResult.update({
      where: { id: gradingResultId },
      data: {
        finalGrade: input.finalGrade,
        overrideReason: input.overrideReason,
        wasOverridden: true,
        reviewStatus: ReviewStatus.OVERRIDDEN,
        reviewedByMembershipId,
        reviewedAt: new Date(),
      },
    });
  }

  private async assertBelongsToOrg(organizationId: string, gradingResultId: string): Promise<void> {
    const exists = await this.prisma.gradingResult.findFirst({
      where: { id: gradingResultId, organizationId },
      select: { id: true },
    });
    if (!exists) {
      throw new NotFoundException(`Grading result ${gradingResultId} not found`);
    }
  }
}
