import type { LoginResponse, RegisterResponse, SelectOrganizationResponse } from '@diagnostics/types';
import { Body, Controller, HttpCode, HttpStatus, Post, Req, UseGuards } from '@nestjs/common';
import { IsString } from 'class-validator';

import type { AuthenticatedRequest } from '../../common/interfaces/request-context.interface';

import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import type { JwtPayload } from './interfaces/jwt-payload.interface';

class RefreshTokenDto {
  @IsString()
  refreshToken!: string;
}

class SelectOrganizationDto {
  @IsString()
  organizationId!: string;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  register(@Body() dto: RegisterDto): Promise<RegisterResponse> {
    return this.authService.register(dto);
  }

  @HttpCode(HttpStatus.OK)
  @Post('login')
  login(@Body() dto: LoginDto): Promise<LoginResponse> {
    return this.authService.login(dto);
  }

  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto.refreshToken);
  }

  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @Post('select-organization')
  selectOrganization(
    @Req() request: AuthenticatedRequest,
    @Body() dto: SelectOrganizationDto,
  ): Promise<SelectOrganizationResponse> {
    const jwtUser = request.user as unknown as JwtPayload;
    return this.authService.selectOrganization(jwtUser.sub, dto.organizationId);
  }
}
