import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

import type { PaginationDto } from '../../common/dto/pagination.dto';
import { PrismaService } from '../../database/prisma.service';

import type { CreateFeedbackDto } from './dto/create-feedback.dto';

@Injectable()
export class ReviewerFeedbackService {
  constructor(private readonly prisma: PrismaService) {}

  async create(organizationId: string, reviewedByMembershipId: string, dto: CreateFeedbackDto) {
    return this.prisma.reviewerFeedback.create({
      data: {
        organizationId,
        inspectionId: dto.inspectionId,
        aiPredictionId: dto.aiPredictionId,
        reviewedByMembershipId,
        agreedWithPrediction: dto.agreedWithPrediction,
        correctedGrade: dto.correctedGrade,
        defectCorrections: (dto.defectCorrections ?? []) as unknown as Prisma.InputJsonValue,
        notes: dto.notes,
      },
    });
  }

  async findForInspection(organizationId: string, inspectionId: string) {
    return this.prisma.reviewerFeedback.findMany({
      where: { organizationId, inspectionId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findAll(organizationId: string, pagination: PaginationDto) {
    const where = { organizationId };
    const [items, totalItems] = await Promise.all([
      this.prisma.reviewerFeedback.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.take,
      }),
      this.prisma.reviewerFeedback.count({ where }),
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
}
