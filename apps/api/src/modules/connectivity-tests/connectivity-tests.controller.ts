import { Role } from '@diagnostics/types';
import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { IsString } from 'class-validator';

import { CurrentTenant } from '../../common/decorators/tenant.decorator';
import { TenantGuard } from '../../common/guards/tenant.guard';
import type { RequestContext } from '../../common/interfaces/request-context.interface';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

import { ConnectivityTestsService } from './connectivity-tests.service';
import { SubmitConnectivityTestDto } from './dto/submit-connectivity-test.dto';

class ListConnectivityTestsQueryDto {
  @IsString()
  sessionId!: string;
}

@Controller('connectivity-tests')
@UseGuards(JwtAuthGuard, TenantGuard)
export class ConnectivityTestsController {
  constructor(private readonly connectivityTestsService: ConnectivityTestsService) {}

  @Get()
  findForSession(
    @CurrentTenant() ctx: RequestContext,
    @Query() query: ListConnectivityTestsQueryDto,
  ) {
    return this.connectivityTestsService.findForSession(ctx.organizationId, query.sessionId);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.TECHNICIAN, Role.ORG_ADMIN, Role.SUPER_ADMIN)
  submit(@CurrentTenant() ctx: RequestContext, @Body() dto: SubmitConnectivityTestDto) {
    return this.connectivityTestsService.submit(ctx.organizationId, dto);
  }
}
