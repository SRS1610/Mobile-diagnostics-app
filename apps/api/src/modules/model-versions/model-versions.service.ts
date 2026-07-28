import { Injectable, NotFoundException } from '@nestjs/common';
import { ModelStage, type Prisma } from '@prisma/client';

import type { PaginationDto } from '../../common/dto/pagination.dto';
import { PrismaService } from '../../database/prisma.service';

export interface CreateModelVersionInput {
  name: string;
  version: string;
  artifactUri: string;
  metrics?: Record<string, number>;
}

@Injectable()
export class ModelVersionsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(pagination: PaginationDto) {
    const [items, totalItems] = await Promise.all([
      this.prisma.modelVersion.findMany({
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.take,
      }),
      this.prisma.modelVersion.count(),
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
    const modelVersion = await this.prisma.modelVersion.findUnique({ where: { id } });
    if (!modelVersion) {
      throw new NotFoundException(`Model version ${id} not found`);
    }
    return modelVersion;
  }

  async create(input: CreateModelVersionInput) {
    return this.prisma.modelVersion.create({
      data: {
        name: input.name,
        version: input.version,
        artifactUri: input.artifactUri,
        metrics: (input.metrics ?? {}) as Prisma.InputJsonValue,
        stage: ModelStage.TRAINING,
      },
    });
  }

  /** Moves a model version to a new lifecycle stage; stamps promotedAt on reaching PRODUCTION. */
  async promote(id: string, stage: ModelStage) {
    await this.findOneOrThrow(id);

    return this.prisma.modelVersion.update({
      where: { id },
      data: {
        stage,
        promotedAt: stage === ModelStage.PRODUCTION ? new Date() : undefined,
      },
    });
  }
}
