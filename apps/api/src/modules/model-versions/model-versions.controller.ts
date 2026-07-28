import { Role } from '@diagnostics/types';
import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ModelStage } from '@prisma/client';
import { IsEnum, IsObject, IsOptional, IsString, MinLength } from 'class-validator';

import { PaginationDto } from '../../common/dto/pagination.dto';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

import { ModelVersionsService } from './model-versions.service';

class CreateModelVersionDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsString()
  @MinLength(1)
  version!: string;

  @IsString()
  @MinLength(1)
  artifactUri!: string;

  @IsOptional()
  @IsObject()
  metrics?: Record<string, number>;
}

class PromoteModelVersionDto {
  @IsEnum(ModelStage)
  stage!: ModelStage;
}

/**
 * Model versions are a platform-global resource (one trained model serves
 * every organization), so only JwtAuthGuard + TenantGuard (to resolve the
 * caller's role) apply here — there's no per-organization data to scope.
 */
@Controller('model-versions')
@UseGuards(JwtAuthGuard, TenantGuard)
export class ModelVersionsController {
  constructor(private readonly modelVersionsService: ModelVersionsService) {}

  @Get()
  findAll(@Query() pagination: PaginationDto) {
    return this.modelVersionsService.findAll(pagination);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.modelVersionsService.findOneOrThrow(id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.SUPER_ADMIN)
  create(@Body() dto: CreateModelVersionDto) {
    return this.modelVersionsService.create(dto);
  }

  @Patch(':id/promote')
  @UseGuards(RolesGuard)
  @Roles(Role.SUPER_ADMIN)
  promote(@Param('id') id: string, @Body() dto: PromoteModelVersionDto) {
    return this.modelVersionsService.promote(id, dto.stage);
  }
}
