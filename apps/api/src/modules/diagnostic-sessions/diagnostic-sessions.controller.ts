import { Role } from '@diagnostics/types';
import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { SessionStatus } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';

import { CurrentTenant } from '../../common/decorators/tenant.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { TenantGuard } from '../../common/guards/tenant.guard';
import type { RequestContext } from '../../common/interfaces/request-context.interface';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

import { DiagnosticSessionsService } from './diagnostic-sessions.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { UpdateSessionStatusDto } from './dto/update-session-status.dto';

class ListSessionsQueryDto extends PaginationDto {
  @IsOptional()
  @IsEnum(SessionStatus)
  status?: SessionStatus;

  @IsOptional()
  @IsString()
  deviceId?: string;
}

@Controller('diagnostic-sessions')
@UseGuards(JwtAuthGuard, TenantGuard)
export class DiagnosticSessionsController {
  constructor(private readonly diagnosticSessionsService: DiagnosticSessionsService) {}

  @Get()
  findAll(@CurrentTenant() ctx: RequestContext, @Query() query: ListSessionsQueryDto) {
    return this.diagnosticSessionsService.findAll(ctx.organizationId, query, {
      status: query.status,
      deviceId: query.deviceId,
    });
  }

  @Get(':id')
  findOne(@CurrentTenant() ctx: RequestContext, @Param('id') id: string) {
    return this.diagnosticSessionsService.findOneOrThrow(ctx.organizationId, id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.TECHNICIAN, Role.ORG_ADMIN, Role.SUPER_ADMIN)
  create(@CurrentTenant() ctx: RequestContext, @Body() dto: CreateSessionDto) {
    return this.diagnosticSessionsService.create(ctx.organizationId, ctx.membershipId, dto);
  }

  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles(Role.TECHNICIAN, Role.REVIEWER, Role.ORG_ADMIN, Role.SUPER_ADMIN)
  updateStatus(
    @CurrentTenant() ctx: RequestContext,
    @Param('id') id: string,
    @Body() dto: UpdateSessionStatusDto,
  ) {
    return this.diagnosticSessionsService.updateStatus(ctx.organizationId, id, dto.status);
  }
}
