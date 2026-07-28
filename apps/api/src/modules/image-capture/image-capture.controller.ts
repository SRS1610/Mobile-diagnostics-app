import { Role } from '@diagnostics/types';
import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { IsString, MinLength } from 'class-validator';

import { CurrentTenant } from '../../common/decorators/tenant.decorator';
import { TenantGuard } from '../../common/guards/tenant.guard';
import type { RequestContext } from '../../common/interfaces/request-context.interface';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

import { RegisterImageDto } from './dto/register-image.dto';
import { ImageCaptureService } from './image-capture.service';

class RequestUploadUrlDto {
  @IsString()
  @MinLength(1)
  sessionId!: string;

  @IsString()
  @MinLength(1)
  fileName!: string;

  @IsString()
  @MinLength(1)
  contentType!: string;
}

@Controller('image-capture')
@UseGuards(JwtAuthGuard, TenantGuard)
export class ImageCaptureController {
  constructor(private readonly imageCaptureService: ImageCaptureService) {}

  @Get('session/:sessionId')
  findForSession(@CurrentTenant() ctx: RequestContext, @Param('sessionId') sessionId: string) {
    return this.imageCaptureService.findCaptureSetForSession(ctx.organizationId, sessionId);
  }

  @Get(':captureSetId')
  findOne(@CurrentTenant() ctx: RequestContext, @Param('captureSetId') captureSetId: string) {
    return this.imageCaptureService.findCaptureSet(ctx.organizationId, captureSetId);
  }

  @Post('upload-url')
  @UseGuards(RolesGuard)
  @Roles(Role.TECHNICIAN, Role.ORG_ADMIN, Role.SUPER_ADMIN)
  requestUploadUrl(@CurrentTenant() ctx: RequestContext, @Body() dto: RequestUploadUrlDto) {
    return this.imageCaptureService.requestUploadUrl(ctx.organizationId, dto);
  }

  @Post('register')
  @UseGuards(RolesGuard)
  @Roles(Role.TECHNICIAN, Role.ORG_ADMIN, Role.SUPER_ADMIN)
  registerImage(@CurrentTenant() ctx: RequestContext, @Body() dto: RegisterImageDto) {
    return this.imageCaptureService.registerImage(ctx.organizationId, dto);
  }
}
