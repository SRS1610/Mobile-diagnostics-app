import { Role } from '@diagnostics/types';
import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { IsBoolean, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

import { CurrentTenant } from '../../common/decorators/tenant.decorator';
import { TenantGuard } from '../../common/guards/tenant.guard';
import type { RequestContext } from '../../common/interfaces/request-context.interface';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

import { OrganizationsService } from './organizations.service';

class UpdateOrganizationSettingsDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  lowConfidenceReviewThreshold?: number;

  @IsOptional()
  @IsBoolean()
  requireReviewBeforeFinalization?: boolean;

  @IsOptional()
  @IsString()
  defaultGradingRulesetVersion?: string;
}

@Controller('organizations')
@UseGuards(JwtAuthGuard, TenantGuard)
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Get('current')
  getCurrent(@CurrentTenant() ctx: RequestContext) {
    return this.organizationsService.findByIdOrThrow(ctx.organizationId);
  }

  @Get('current/settings')
  getCurrentSettings(@CurrentTenant() ctx: RequestContext) {
    return this.organizationsService.getSettings(ctx.organizationId);
  }

  @Patch('current/settings')
  @UseGuards(RolesGuard)
  @Roles(Role.ORG_ADMIN, Role.SUPER_ADMIN)
  updateCurrentSettings(
    @CurrentTenant() ctx: RequestContext,
    @Body() dto: UpdateOrganizationSettingsDto,
  ) {
    return this.organizationsService.updateSettings(ctx.organizationId, dto);
  }
}
