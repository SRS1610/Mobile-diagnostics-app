import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { SessionStatus } from '@prisma/client';

import type { PaginationDto } from '../../common/dto/pagination.dto';
import { PrismaService } from '../../database/prisma.service';
import { sessionWithTestsInclude } from '../../database/prisma.types';

import type { CreateSessionDto } from './dto/create-session.dto';

/**
 * Deterministic, auditable session lifecycle. Every transition is explicit —
 * there is no AI involvement in hardware/button/sensor/connectivity test
 * status or in advancing a session between stages.
 */
const ALLOWED_TRANSITIONS: Record<SessionStatus, SessionStatus[]> = {
  DRAFT: [SessionStatus.HARDWARE_TESTING, SessionStatus.CANCELLED],
  HARDWARE_TESTING: [SessionStatus.COSMETIC_CAPTURE, SessionStatus.CANCELLED],
  COSMETIC_CAPTURE: [SessionStatus.PENDING_REVIEW, SessionStatus.CANCELLED],
  PENDING_REVIEW: [SessionStatus.COMPLETED, SessionStatus.CANCELLED],
  COMPLETED: [],
  CANCELLED: [],
};

export interface SessionFilters {
  status?: SessionStatus;
  deviceId?: string;
}

@Injectable()
export class DiagnosticSessionsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(organizationId: string, createdByMembershipId: string, dto: CreateSessionDto) {
    const device = await this.prisma.device.findFirst({
      where: { id: dto.deviceId, organizationId },
    });
    if (!device) {
      throw new NotFoundException(`Device ${dto.deviceId} not found in this organization`);
    }

    return this.prisma.diagnosticSession.create({
      data: {
        organizationId,
        deviceId: dto.deviceId,
        createdByMembershipId,
        status: SessionStatus.DRAFT,
      },
      include: sessionWithTestsInclude,
    });
  }

  async findAll(organizationId: string, pagination: PaginationDto, filters: SessionFilters) {
    const where = {
      organizationId,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.deviceId ? { deviceId: filters.deviceId } : {}),
    };

    const [items, totalItems] = await Promise.all([
      this.prisma.diagnosticSession.findMany({
        where,
        include: sessionWithTestsInclude,
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.take,
      }),
      this.prisma.diagnosticSession.count({ where }),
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
    const session = await this.prisma.diagnosticSession.findFirst({
      where: { id, organizationId },
      include: sessionWithTestsInclude,
    });

    if (!session) {
      throw new NotFoundException(`Diagnostic session ${id} not found`);
    }

    return session;
  }

  async updateStatus(organizationId: string, id: string, nextStatus: SessionStatus) {
    const session = await this.findOneOrThrow(organizationId, id);

    const allowedNext = ALLOWED_TRANSITIONS[session.status];
    if (!allowedNext.includes(nextStatus)) {
      throw new BadRequestException(
        `Cannot transition session from ${session.status} to ${nextStatus}`,
      );
    }

    const now = new Date();
    return this.prisma.diagnosticSession.update({
      where: { id },
      data: {
        status: nextStatus,
        startedAt: nextStatus === SessionStatus.HARDWARE_TESTING ? now : session.startedAt,
        completedAt: nextStatus === SessionStatus.COMPLETED ? now : session.completedAt,
      },
      include: sessionWithTestsInclude,
    });
  }
}
