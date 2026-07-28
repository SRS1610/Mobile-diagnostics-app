import { Role } from '@diagnostics/types';
import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { IsString } from 'class-validator';

import { CurrentTenant } from '../../common/decorators/tenant.decorator';
import { TenantGuard } from '../../common/guards/tenant.guard';
import type { RequestContext } from '../../common/interfaces/request-context.interface';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

import { SubmitSensorTestDto } from './dto/submit-sensor-test.dto';
import { SensorTestsService } from './sensor-tests.service';

class ListSensorTestsQueryDto {
  @IsString()
  sessionId!: string;
}

@Controller('sensor-tests')
@UseGuards(JwtAuthGuard, TenantGuard)
export class SensorTestsController {
  constructor(private readonly sensorTestsService: SensorTestsService) {}

  @Get()
  findForSession(@CurrentTenant() ctx: RequestContext, @Query() query: ListSensorTestsQueryDto) {
    return this.sensorTestsService.findForSession(ctx.organizationId, query.sessionId);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.TECHNICIAN, Role.ORG_ADMIN, Role.SUPER_ADMIN)
  submit(@CurrentTenant() ctx: RequestContext, @Body() dto: SubmitSensorTestDto) {
    return this.sensorTestsService.submit(ctx.organizationId, dto);
  }
}
