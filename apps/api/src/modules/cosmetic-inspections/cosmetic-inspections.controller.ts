import { Role } from '@diagnostics/types';
import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { InspectionStatus } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';

import { CurrentTenant } from '../../common/decorators/tenant.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { TenantGuard } from '../../common/guards/tenant.guard';
import type { RequestContext } from '../../common/interfaces/request-context.interface';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

import { CosmeticInspectionsService } from './cosmetic-inspections.service';
import { ReviewInspectionDto } from './dto/review-inspection.dto';
import { TriggerInspectionDto } from './dto/trigger-inspection.dto';

class ListInspectionsQueryDto extends PaginationDto {
  @IsOptional()
  @IsEnum(InspectionStatus)
  status?: InspectionStatus;
}

@Controller('cosmetic-inspections')
@UseGuards(JwtAuthGuard, TenantGuard)
export class CosmeticInspectionsController {
  constructor(private readonly cosmeticInspectionsService: CosmeticInspectionsService) {}

  /** Defaults to NEEDS_REVIEW — this is what powers the admin review queue. */
  @Get()
  findAll(@CurrentTenant() ctx: RequestContext, @Query() query: ListInspectionsQueryDto) {
    return this.cosmeticInspectionsService.findAll(ctx.organizationId, query, {
      status: query.status,
    });
  }

  @Get(':id')
  findOne(@CurrentTenant() ctx: RequestContext, @Param('id') id: string) {
    return this.cosmeticInspectionsService.findOneOrThrow(ctx.organizationId, id);
  }

  @Post('trigger')
  @UseGuards(RolesGuard)
  @Roles(Role.TECHNICIAN, Role.ORG_ADMIN, Role.SUPER_ADMIN)
  trigger(@CurrentTenant() ctx: RequestContext, @Body() dto: TriggerInspectionDto) {
    return this.cosmeticInspectionsService.trigger(ctx.organizationId, dto);
  }

  @Patch(':id/review')
  @UseGuards(RolesGuard)
  @Roles(Role.REVIEWER, Role.ORG_ADMIN, Role.SUPER_ADMIN)
  review(
    @CurrentTenant() ctx: RequestContext,
    @Param('id') id: string,
    @Body() dto: ReviewInspectionDto,
  ) {
    return this.cosmeticInspectionsService.review(ctx.organizationId, id, ctx.membershipId, dto);
  }
}
