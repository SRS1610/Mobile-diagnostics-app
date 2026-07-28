import { Role } from '@diagnostics/types';
import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuditAction } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';

import { CurrentTenant } from '../../common/decorators/tenant.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { TenantGuard } from '../../common/guards/tenant.guard';
import type { RequestContext } from '../../common/interfaces/request-context.interface';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

import { AuditLogsService } from './audit-logs.service';

class ListAuditLogsQueryDto extends PaginationDto {
  @IsOptional()
  @IsString()
  entityType?: string;

  @IsOptional()
  @IsString()
  entityId?: string;

  @IsOptional()
  @IsEnum(AuditAction)
  action?: AuditAction;
}

/** Read-only: audit log rows are only ever created by other services calling AuditLogsService.record(). */
@Controller('audit-logs')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
@Roles(Role.ORG_ADMIN, Role.SUPER_ADMIN)
export class AuditLogsController {
  constructor(private readonly auditLogsService: AuditLogsService) {}

  @Get()
  findAll(@CurrentTenant() ctx: RequestContext, @Query() query: ListAuditLogsQueryDto) {
    return this.auditLogsService.findAll(ctx.organizationId, query, {
      entityType: query.entityType,
      entityId: query.entityId,
      action: query.action,
    });
  }
}
