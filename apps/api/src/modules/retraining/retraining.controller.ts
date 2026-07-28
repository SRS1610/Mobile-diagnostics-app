import { Role } from '@diagnostics/types';
import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';

import { CurrentTenant } from '../../common/decorators/tenant.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { TenantGuard } from '../../common/guards/tenant.guard';
import type { RequestContext } from '../../common/interfaces/request-context.interface';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

import { CreateRetrainingJobDto } from './dto/create-retraining-job.dto';
import { RetrainingService } from './retraining.service';

@Controller('retraining-jobs')
@UseGuards(JwtAuthGuard, TenantGuard)
export class RetrainingController {
  constructor(private readonly retrainingService: RetrainingService) {}

  @Get()
  findAll(@Query() pagination: PaginationDto) {
    return this.retrainingService.findAll(pagination);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.retrainingService.findOneOrThrow(id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.SUPER_ADMIN)
  create(@CurrentTenant() ctx: RequestContext, @Body() dto: CreateRetrainingJobDto) {
    return this.retrainingService.create(ctx.membershipId, dto);
  }
}
