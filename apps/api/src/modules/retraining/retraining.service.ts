import { Injectable, NotFoundException } from '@nestjs/common';
import { RetrainingJobStatus } from '@prisma/client';

import type { PaginationDto } from '../../common/dto/pagination.dto';
import { PrismaService } from '../../database/prisma.service';

import type { CreateRetrainingJobDto } from './dto/create-retraining-job.dto';

/**
 * Retraining jobs are platform-global (one model corpus, fed by feedback
 * across every organization). This service only manages job bookkeeping —
 * actually running a training run is an external ML pipeline concern; a
 * BullMQ consumer on the `retraining` queue (see app.constants.ts) or an
 * external orchestrator would call markRunning/markSucceeded/markFailed as
 * the job progresses.
 */
@Injectable()
export class RetrainingService {
  constructor(private readonly prisma: PrismaService) {}

  async create(triggeredByMembershipId: string, dto: CreateRetrainingJobDto) {
    const feedbackSampleCount = await this.prisma.reviewerFeedback.count();

    return this.prisma.retrainingJob.create({
      data: {
        baseModelVersionId: dto.baseModelVersionId,
        triggeredByMembershipId,
        feedbackSampleCount,
        status: RetrainingJobStatus.QUEUED,
      },
    });
  }

  async findAll(pagination: PaginationDto) {
    const [items, totalItems] = await Promise.all([
      this.prisma.retrainingJob.findMany({
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.take,
      }),
      this.prisma.retrainingJob.count(),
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

  async findOneOrThrow(id: string) {
    const job = await this.prisma.retrainingJob.findUnique({ where: { id } });
    if (!job) {
      throw new NotFoundException(`Retraining job ${id} not found`);
    }
    return job;
  }

  async markRunning(id: string) {
    return this.prisma.retrainingJob.update({
      where: { id },
      data: { status: RetrainingJobStatus.RUNNING, startedAt: new Date() },
    });
  }

  async markSucceeded(id: string, resultingModelVersionId: string) {
    return this.prisma.retrainingJob.update({
      where: { id },
      data: {
        status: RetrainingJobStatus.SUCCEEDED,
        resultingModelVersionId,
        completedAt: new Date(),
      },
    });
  }

  async markFailed(id: string, failureReason: string) {
    return this.prisma.retrainingJob.update({
      where: { id },
      data: { status: RetrainingJobStatus.FAILED, failureReason, completedAt: new Date() },
    });
  }
}
