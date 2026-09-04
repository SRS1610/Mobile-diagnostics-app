import type { Role } from '@diagnostics/types';

/**
 * Shape of the access token as consumed here. Issued by Supabase Auth, not
 * self-signed — `organizationId`/`role` are never present in it.
 * TenantGuard derives both per-request from the database plus the
 * `X-Organization-Id` header instead of trusting embedded token claims.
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
