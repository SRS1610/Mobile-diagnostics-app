import { Role } from '@diagnostics/types';
import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { PartialType } from '@nestjs/mapped-types';

import { CurrentTenant } from '../../common/decorators/tenant.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { TenantGuard } from '../../common/guards/tenant.guard';
import type { RequestContext } from '../../common/interfaces/request-context.interface';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

import { DeviceModelsService } from './device-models.service';
import { CreateDeviceModelDto } from './dto/create-device-model.dto';

class UpdateDeviceModelDto extends PartialType(CreateDeviceModelDto) {}

@Controller('device-models')
@UseGuards(JwtAuthGuard, TenantGuard)
export class DeviceModelsController {
  constructor(private readonly deviceModelsService: DeviceModelsService) {}

  @Get()
  findAll(@CurrentTenant() ctx: RequestContext, @Query() pagination: PaginationDto) {
    return this.deviceModelsService.findAll(ctx.organizationId, pagination);
  }

  @Get(':id')
  findOne(@CurrentTenant() ctx: RequestContext, @Param('id') id: string) {
    return this.deviceModelsService.findOneOrThrow(ctx.organizationId, id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.ORG_ADMIN, Role.TECHNICIAN, Role.SUPER_ADMIN)
  create(@CurrentTenant() ctx: RequestContext, @Body() dto: CreateDeviceModelDto) {
    return this.deviceModelsService.create(ctx.organizationId, dto);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.ORG_ADMIN, Role.SUPER_ADMIN)
  update(
    @CurrentTenant() ctx: RequestContext,
    @Param('id') id: string,
    @Body() dto: UpdateDeviceModelDto,
  ) {
    return this.deviceModelsService.update(ctx.organizationId, id, dto);
  }

  @Patch(':id/deactivate')
  @UseGuards(RolesGuard)
  @Roles(Role.ORG_ADMIN, Role.SUPER_ADMIN)
  deactivate(@CurrentTenant() ctx: RequestContext, @Param('id') id: string) {
    return this.deviceModelsService.deactivate(ctx.organizationId, id);
  }
}
