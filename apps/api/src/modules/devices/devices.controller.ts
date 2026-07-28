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

import { DevicesService } from './devices.service';
import { CreateDeviceDto } from './dto/create-device.dto';

class UpdateDeviceDto extends PartialType(CreateDeviceDto) {}

@Controller('devices')
@UseGuards(JwtAuthGuard, TenantGuard)
export class DevicesController {
  constructor(private readonly devicesService: DevicesService) {}

  @Get()
  findAll(@CurrentTenant() ctx: RequestContext, @Query() pagination: PaginationDto) {
    return this.devicesService.findAll(ctx.organizationId, pagination);
  }

  @Get(':id')
  findOne(@CurrentTenant() ctx: RequestContext, @Param('id') id: string) {
    return this.devicesService.findOneOrThrow(ctx.organizationId, id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.TECHNICIAN, Role.ORG_ADMIN, Role.SUPER_ADMIN)
  create(@CurrentTenant() ctx: RequestContext, @Body() dto: CreateDeviceDto) {
    return this.devicesService.create(ctx.organizationId, dto);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.TECHNICIAN, Role.ORG_ADMIN, Role.SUPER_ADMIN)
  update(
    @CurrentTenant() ctx: RequestContext,
    @Param('id') id: string,
    @Body() dto: UpdateDeviceDto,
  ) {
    return this.devicesService.update(ctx.organizationId, id, dto);
  }
}
