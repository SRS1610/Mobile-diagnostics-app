import type { Role } from '@diagnostics/types';
import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import type { AuthenticatedRequest } from '../../../common/interfaces/request-context.interface';
import { ROLES_KEY } from '../decorators/roles.decorator';

/**
 * Reads the roles required by `@Roles(...)` and compares against
 * `request.context.role`. Must run after TenantGuard, which is what
 * populates `request.context` in the first place.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    return requiredRoles.includes(request.context.role);
  }
}
