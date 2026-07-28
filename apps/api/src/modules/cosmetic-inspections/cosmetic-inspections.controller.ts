import { Role } from '@diagnostics/types';
import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';

import { CurrentTenant } from '../../common/decorators/tenant.decorator';
import { TenantGuard } from '../../common/guards/tenant.guard';
import type { RequestContext } from '../../common/interfaces/request-context.interface';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

import { CosmeticInspectionsService } from './cosmetic-inspections.service';
import { ReviewInspectionDto } from './dto/review-inspection.dto';
import { TriggerInspectionDto } from './dto/trigger-inspection.dto';

@Controller('cosmetic-inspections')
@UseGuards(JwtAuthGuard, TenantGuard)
export class CosmeticInspectionsController {
  constructor(private readonly cosmeticInspectionsService: CosmeticInspectionsService) {}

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
