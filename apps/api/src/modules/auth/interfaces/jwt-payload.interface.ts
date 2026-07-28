import type { Role } from '@diagnostics/types';

/**
 * Shape encoded into the signed access token. `organizationId`/`role` are
 * absent right after login (a user may hold several memberships) and only
 * populated once `POST /auth/select-organization` re-issues a scoped token.
 */
export interface JwtPayload {
  sub: string; // user id
  email: string;
  organizationId?: string;
  membershipId?: string;
  role?: Role;
  iat?: number;
  exp?: number;
}

/** What Passport attaches to `request.user` after JwtStrategy.validate(). */
export type AuthenticatedUser = JwtPayload;
