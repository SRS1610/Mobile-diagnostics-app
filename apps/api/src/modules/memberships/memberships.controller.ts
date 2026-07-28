import { Role } from '@diagnostics/types';
import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { RoleName } from '@prisma/client';
import { IsEmail, IsEnum } from 'class-validator';

import { CurrentTenant } from '../../common/decorators/tenant.decorator';
import { TenantGuard } from '../../common/guards/tenant.guard';
import type { RequestContext } from '../../common/interfaces/request-context.interface';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

import { MembershipsService } from './memberships.service';

class InviteMemberDto {
  @IsEmail()
  email!: string;

  @IsEnum(RoleName)
  role!: RoleName;
}

class UpdateMembershipRoleDto {
  @IsEnum(RoleName)
  role!: RoleName;
}

@Controller('memberships')
@UseGuards(JwtAuthGuard, TenantGuard)
export class MembershipsController {
  constructor(private readonly membershipsService: MembershipsService) {}

  @Get()
  list(@CurrentTenant() ctx: RequestContext) {
    return this.membershipsService.listForOrganization(ctx.organizationId);
  }

  @Post('invite')
  @UseGuards(RolesGuard)
  @Roles(Role.ORG_ADMIN, Role.SUPER_ADMIN)
  invite(@CurrentTenant() ctx: RequestContext, @Body() dto: InviteMemberDto) {
    return this.membershipsService.invite(ctx.organizationId, dto);
  }

  @Patch(':id/role')
  @UseGuards(RolesGuard)
  @Roles(Role.ORG_ADMIN, Role.SUPER_ADMIN)
  updateRole(@Param('id') membershipId: string, @Body() dto: UpdateMembershipRoleDto) {
    return this.membershipsService.updateRole(membershipId, dto.role);
  }

  @Patch(':id/suspend')
  @UseGuards(RolesGuard)
  @Roles(Role.ORG_ADMIN, Role.SUPER_ADMIN)
  suspend(@Param('id') membershipId: string) {
    return this.membershipsService.suspend(membershipId);
  }

  @Patch(':id/reactivate')
  @UseGuards(RolesGuard)
  @Roles(Role.ORG_ADMIN, Role.SUPER_ADMIN)
  reactivate(@Param('id') membershipId: string) {
    return this.membershipsService.reactivate(membershipId);
  }
}
