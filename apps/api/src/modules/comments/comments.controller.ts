import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { CommentEntityType } from '@prisma/client';
import { IsEnum, IsString, MinLength } from 'class-validator';

import { CurrentTenant } from '../../common/decorators/tenant.decorator';
import { TenantGuard } from '../../common/guards/tenant.guard';
import type { RequestContext } from '../../common/interfaces/request-context.interface';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

import { CommentsService } from './comments.service';

class CreateCommentDto {
  @IsEnum(CommentEntityType)
  entityType!: CommentEntityType;

  @IsString()
  @MinLength(1)
  entityId!: string;

  @IsString()
  @MinLength(1)
  body!: string;
}

class ListCommentsQueryDto {
  @IsEnum(CommentEntityType)
  entityType!: CommentEntityType;

  @IsString()
  @MinLength(1)
  entityId!: string;
}

@Controller('comments')
@UseGuards(JwtAuthGuard, TenantGuard)
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @Get()
  findForEntity(@CurrentTenant() ctx: RequestContext, @Query() query: ListCommentsQueryDto) {
    return this.commentsService.findForEntity(ctx.organizationId, query.entityType, query.entityId);
  }

  @Post()
  create(@CurrentTenant() ctx: RequestContext, @Body() dto: CreateCommentDto) {
    return this.commentsService.create(ctx.organizationId, ctx.membershipId, dto);
  }

  @Delete(':id')
  remove(@CurrentTenant() ctx: RequestContext, @Param('id') id: string) {
    return this.commentsService.remove(ctx.organizationId, id, ctx.membershipId);
  }
}
