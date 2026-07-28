import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InspectionStatus, ModelStage } from '@prisma/client';

import type { PaginationDto } from '../../common/dto/pagination.dto';
import { PrismaService } from '../../database/prisma.service';
import { deviceWithModelInclude } from '../../database/prisma.types';
import { GradingService } from '../grading/grading.service';

import { ReviewDecision, type ReviewInspectionDto } from './dto/review-inspection.dto';
import type { TriggerInspectionDto } from './dto/trigger-inspection.dto';

const inspectionDetailInclude = {
  detectedDefects: true,
  aiPrediction: true,
  gradingResult: true,
  captureSet: { include: { images: true } },
} as const;

const inspectionListInclude = {
  aiPrediction: true,
  gradingResult: true,
  captureSet: {
    include: {
      session: { include: { device: { include: deviceWithModelInclude } } },
    },
  },
} as const;

@Injectable()
export class CosmeticInspectionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gradingService: GradingService,
  ) {}

  /**
   * Creates the inspection record in PENDING status against the latest
   * deployable model version. Running the actual inference (calling
   * apps/cv-service, persisting DetectedDefect/AIPrediction rows, and
   * advancing this record to COMPLETED/FAILED/NEEDS_REVIEW) is owned by
   * AIPredictionsService — see modules/ai-predictions.
   */
  async trigger(organizationId: string, dto: TriggerInspectionDto) {
    const captureSet = await this.prisma.imageCaptureSet.findFirst({
      where: { id: dto.captureSetId, organizationId },
    });
    if (!captureSet) {
      throw new NotFoundException(`Capture set ${dto.captureSetId} not found`);
    }
    if (!captureSet.isComplete) {
      throw new BadRequestException('Capture set is missing required image poses');
    }

    const modelVersion = await this.prisma.modelVersion.findFirst({
      where: { stage: { in: [ModelStage.PRODUCTION, ModelStage.CANARY, ModelStage.STAGING] } },
      orderBy: [{ promotedAt: 'desc' }, { createdAt: 'desc' }],
    });
    if (!modelVersion) {
      throw new BadRequestException('No deployable cosmetic-inspection model version is available');
    }

    return this.prisma.cosmeticInspection.create({
      data: {
        organizationId,
        captureSetId: dto.captureSetId,
        modelVersionId: modelVersion.id,
        status: InspectionStatus.PENDING,
      },
      include: inspectionDetailInclude,
    });
  }

  /** Powers the admin review-queue list — defaults to NEEDS_REVIEW when no status filter is given. */
  async findAll(
    organizationId: string,
    pagination: PaginationDto,
    filters: { status?: InspectionStatus } = {},
  ) {
    const where = {
      organizationId,
      status: filters.status ?? InspectionStatus.NEEDS_REVIEW,
    };

    const [items, totalItems] = await Promise.all([
      this.prisma.cosmeticInspection.findMany({
        where,
        include: inspectionListInclude,
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.take,
      }),
      this.prisma.cosmeticInspection.count({ where }),
    ]);

    return {
      items,
      meta: {
        page: pagination.page,
        pageSize: pagination.pageSize,
        totalItems,
        totalPages: Math.ceil(totalItems / pagination.pageSize),
      },
    };
  }

  async findOneOrThrow(organizationId: string, id: string) {
    const inspection = await this.prisma.cosmeticInspection.findFirst({
      where: { id, organizationId },
      include: inspectionDetailInclude,
    });
    if (!inspection) {
      throw new NotFoundException(`Cosmetic inspection ${id} not found`);
    }
    return inspection;
  }

  async updateStatus(
    organizationId: string,
    id: string,
    status: InspectionStatus,
    options?: { failureReason?: string },
  ) {
    await this.findOneOrThrow(organizationId, id);

    return this.prisma.cosmeticInspection.update({
      where: { id },
      data: {
        status,
        completedAt: status === InspectionStatus.COMPLETED ? new Date() : undefined,
        failureReason: options?.failureReason,
      },
      include: inspectionDetailInclude,
    });
  }

  /** Reviewer approves the AI grade as-is, or overrides it; may also dismiss false-positive detections. */
  async review(
    organizationId: string,
    id: string,
    reviewedByMembershipId: string,
    dto: ReviewInspectionDto,
  ) {
    const inspection = await this.findOneOrThrow(organizationId, id);

    if (!inspection.gradingResult) {
      throw new BadRequestException('This inspection has not completed AI grading yet');
    }

    if (dto.dismissedDefectIds?.length) {
      await this.prisma.detectedDefect.updateMany({
        where: { id: { in: dto.dismissedDefectIds }, inspectionId: id, organizationId },
        data: { dismissedByReviewer: true },
      });
    }

    if (dto.decision === ReviewDecision.OVERRIDE) {
      await this.gradingService.override(
        organizationId,
        inspection.gradingResult.id,
        reviewedByMembershipId,
        {
          finalGrade: dto.finalGrade!,
          overrideReason: dto.overrideReason!,
        },
      );
    } else {
      await this.gradingService.approve(
        organizationId,
        inspection.gradingResult.id,
        reviewedByMembershipId,
      );
    }

    return this.findOneOrThrow(organizationId, id);
  }
}
