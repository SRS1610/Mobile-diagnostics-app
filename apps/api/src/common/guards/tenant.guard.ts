import type { Role } from '@diagnostics/types';
import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

import { PrismaService } from '../../database/prisma.service';
import type { AuthenticatedRequest } from '../interfaces/request-context.interface';

/**
 * Resolves and attaches `request.context` (RequestContext) for every
 * tenant-scoped route. Requires JwtAuthGuard to have run first so
 * `request.user` (JwtPayload) is populated.
 *
 * Re-derives membership/role from the database rather than trusting the
 * JWT's embedded organizationId/role blindly, so a suspended membership or
 * role change takes effect immediately instead of waiting for token expiry.
 */
@Injectable()
export class TenantGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const jwtUser = (request as any).user as
      { sub: string; email: string; organizationId?: string } | undefined;

    if (!jwtUser) {
      throw new ForbiddenException('Missing authenticated user context');
    }

    const organizationId =
      jwtUser.organizationId ?? (request.headers['x-organization-id'] as string | undefined);

    if (!organizationId) {
      throw new ForbiddenException('No organization selected for this request');
    }

    const membership = await this.prisma.membership.findUnique({
      where: { organizationId_userId: { organizationId, userId: jwtUser.sub } },
      include: { role: true },
    });

    if (!membership || membership.status !== 'ACTIVE') {
      throw new ForbiddenException('No active membership in this organization');
    }

    request.context = {
      userId: jwtUser.sub,
      email: jwtUser.email,
      organizationId,
      membershipId: membership.id,
      // Prisma's generated RoleName enum and @diagnostics/types' Role enum
      // are separately-declared enums with identical string values (the
      // Prisma schema can't import from the TS package) — safe to bridge
      // with a type-level cast.
      role: membership.role.name as unknown as Role,
    };

    return true;
  }
}
