import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/** Validates the bearer access token; populates `request.user` with JwtPayload. */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
