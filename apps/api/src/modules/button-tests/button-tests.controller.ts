import { Role } from '@diagnostics/types';
import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { IsString } from 'class-validator';

import { CurrentTenant } from '../../common/decorators/tenant.decorator';
import { TenantGuard } from '../../common/guards/tenant.guard';
import type { RequestContext } from '../../common/interfaces/request-context.interface';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

import { ButtonTestsService } from './button-tests.service';
import { SubmitButtonTestDto } from './dto/submit-button-test.dto';

class ListButtonTestsQueryDto {
  @IsString()
  sessionId!: string;
}

@Controller('button-tests')
@UseGuards(JwtAuthGuard, TenantGuard)
export class ButtonTestsController {
  constructor(private readonly buttonTestsService: ButtonTestsService) {}

  @Get()
  findForSession(@CurrentTenant() ctx: RequestContext, @Query() query: ListButtonTestsQueryDto) {
    return this.buttonTestsService.findForSession(ctx.organizationId, query.sessionId);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.TECHNICIAN, Role.ORG_ADMIN, Role.SUPER_ADMIN)
  submit(@CurrentTenant() ctx: RequestContext, @Body() dto: SubmitButtonTestDto) {
    return this.buttonTestsService.submit(ctx.organizationId, dto);
  }
}
