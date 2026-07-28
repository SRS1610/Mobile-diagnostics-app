import type { ExecutionContext } from '@nestjs/common';
import { createParamDecorator } from '@nestjs/common';

import type { AuthenticatedRequest, RequestContext } from '../interfaces/request-context.interface';

/**
 * Injects the resolved RequestContext (populated by TenantGuard) into a
 * controller method: `findAll(@CurrentTenant() ctx: RequestContext)`.
 */
export const CurrentTenant = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): RequestContext => {
    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    return request.context;
  },
);
