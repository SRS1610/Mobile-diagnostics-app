import { Role } from '@diagnostics/types';
import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { IsString } from 'class-validator';

import { CurrentTenant } from '../../common/decorators/tenant.decorator';
import { TenantGuard } from '../../common/guards/tenant.guard';
import type { RequestContext } from '../../common/interfaces/request-context.interface';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

import { SubmitHardwareTestDto } from './dto/submit-hardware-test.dto';
import { HardwareTestsService } from './hardware-tests.service';

class ListHardwareTestsQueryDto {
  @IsString()
  sessionId!: string;
}

@Controller('hardware-tests')
@UseGuards(JwtAuthGuard, TenantGuard)
export class HardwareTestsController {
  constructor(private readonly hardwareTestsService: HardwareTestsService) {}

  @Get()
  findForSession(@CurrentTenant() ctx: RequestContext, @Query() query: ListHardwareTestsQueryDto) {
    return this.hardwareTestsService.findForSession(ctx.organizationId, query.sessionId);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.TECHNICIAN, Role.ORG_ADMIN, Role.SUPER_ADMIN)
  submit(@CurrentTenant() ctx: RequestContext, @Body() dto: SubmitHardwareTestDto) {
    return this.hardwareTestsService.submit(ctx.organizationId, dto);
  }
}
