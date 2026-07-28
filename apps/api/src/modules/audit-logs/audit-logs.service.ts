import { Injectable } from '@nestjs/common';
import type { AuditAction, Prisma } from '@prisma/client';

import type { PaginationDto } from '../../common/dto/pagination.dto';
import { PrismaService } from '../../database/prisma.service';

export interface RecordAuditLogInput {
  /** Null for platform-level actions not scoped to a single organization. */
  organizationId: string | null;
  actorMembershipId: string | null;
  action: AuditAction;
  entityType: string;
  entityId: string;
  metadata?: Record<string, unknown>;
}

export interface AuditLogFilters {
  entityType?: string;
  entityId?: string;
  action?: AuditAction;
}

/**
 * Append-only audit trail. Every other module that performs a sensitive
 * action (grade overrides, review approvals, report finalization, role
 * changes, model promotions) should call `record()` at the call site —
 * intentionally not wired retroactively into earlier batches' services
 * here, to keep this batch's diff scoped to the audit-log module itself.
 */
@Injectable()
export class AuditLogsService {
  constructor(private readonly prisma: PrismaService) {}

  async record(input: RecordAuditLogInput) {
    return this.prisma.auditLog.create({
      data: {
        organizationId: input.organizationId,
        actorMembershipId: input.actorMembershipId,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        metadata: (input.metadata ?? {}) as Prisma.InputJsonValue,
      },
    });
  }

  async findAll(organizationId: string, pagination: PaginationDto, filters: AuditLogFilters) {
    const where = {
      organizationId,
      ...(filters.entityType ? { entityType: filters.entityType } : {}),
      ...(filters.entityId ? { entityId: filters.entityId } : {}),
      ...(filters.action ? { action: filters.action } : {}),
    };

    const [items, totalItems] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.take,
      }),
      this.prisma.auditLog.count({ where }),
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

  async findForEntity(organizationId: string, entityType: string, entityId: string) {
    return this.prisma.auditLog.findMany({
      where: { organizationId, entityType, entityId },
      orderBy: { createdAt: 'desc' },
    });
  }
}
