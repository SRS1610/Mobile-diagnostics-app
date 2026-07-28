import { Role } from '@diagnostics/types';
import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';

import { CurrentTenant } from '../../common/decorators/tenant.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { TenantGuard } from '../../common/guards/tenant.guard';
import type { RequestContext } from '../../common/interfaces/request-context.interface';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

import { CreateFeedbackDto } from './dto/create-feedback.dto';
import { ReviewerFeedbackService } from './reviewer-feedback.service';

@Controller('reviewer-feedback')
@UseGuards(JwtAuthGuard, TenantGuard)
export class ReviewerFeedbackController {
  constructor(private readonly reviewerFeedbackService: ReviewerFeedbackService) {}

  @Get()
  findAll(@CurrentTenant() ctx: RequestContext, @Query() pagination: PaginationDto) {
    return this.reviewerFeedbackService.findAll(ctx.organizationId, pagination);
  }

  @Get('inspection/:inspectionId')
  findForInspection(
    @CurrentTenant() ctx: RequestContext,
    @Param('inspectionId') inspectionId: string,
  ) {
    return this.reviewerFeedbackService.findForInspection(ctx.organizationId, inspectionId);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.REVIEWER, Role.ORG_ADMIN, Role.SUPER_ADMIN)
  create(@CurrentTenant() ctx: RequestContext, @Body() dto: CreateFeedbackDto) {
    return this.reviewerFeedbackService.create(ctx.organizationId, ctx.membershipId, dto);
  }
}
