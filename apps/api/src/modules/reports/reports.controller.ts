import { Role } from '@diagnostics/types';
import { Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';

import { CurrentTenant } from '../../common/decorators/tenant.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { TenantGuard } from '../../common/guards/tenant.guard';
import type { RequestContext } from '../../common/interfaces/request-context.interface';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

import { ReportsService } from './reports.service';

@Controller('reports')
@UseGuards(JwtAuthGuard, TenantGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get()
  findAll(@CurrentTenant() ctx: RequestContext, @Query() pagination: PaginationDto) {
    return this.reportsService.findAll(ctx.organizationId, pagination);
  }

  @Get('session/:sessionId')
  findForSession(@CurrentTenant() ctx: RequestContext, @Param('sessionId') sessionId: string) {
    return this.reportsService.findForSession(ctx.organizationId, sessionId);
  }

  @Get(':id')
  findOne(@CurrentTenant() ctx: RequestContext, @Param('id') id: string) {
    return this.reportsService.findOneOrThrow(ctx.organizationId, id);
  }

  @Post('session/:sessionId/generate')
  @UseGuards(RolesGuard)
  @Roles(Role.TECHNICIAN, Role.REVIEWER, Role.ORG_ADMIN, Role.SUPER_ADMIN)
  generate(@CurrentTenant() ctx: RequestContext, @Param('sessionId') sessionId: string) {
    return this.reportsService.generate(ctx.organizationId, sessionId);
  }

  @Post('session/:sessionId/finalize')
  @UseGuards(RolesGuard)
  @Roles(Role.REVIEWER, Role.ORG_ADMIN, Role.SUPER_ADMIN)
  finalize(@CurrentTenant() ctx: RequestContext, @Param('sessionId') sessionId: string) {
    return this.reportsService.finalize(ctx.organizationId, sessionId, ctx.membershipId);
  }
}
