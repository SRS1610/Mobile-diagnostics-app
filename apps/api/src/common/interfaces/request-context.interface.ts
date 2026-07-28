import type { Request } from 'express';

import type { Role } from '@diagnostics/types';

/**
 * Populated onto `request.context` by JwtAuthGuard + TenantGuard. Every
 * tenant-scoped controller/service should consume this rather than reaching
 * into raw request/user objects, so scoping logic stays in exactly one place.
 */
export interface RequestContext {
  userId: string;
  email: string;
  /** Resolved once TenantGuard validates the caller's membership. */
  organizationId: string;
  membershipId: string;
  role: Role;
}

/** Express Request augmented with the resolved context, used in controllers. */
export interface AuthenticatedRequest extends Request {
  context: RequestContext;
}
