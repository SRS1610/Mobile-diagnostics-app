import type { Role } from './enums';

/**
 * Authenticated user profile as returned by the API. Distinct from the
 * Prisma `User` model — this is the wire-safe projection (no password hash).
 */
export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  isActive: boolean;
  createdAt: string;
}

/** A user's role within a specific organization. A user may belong to many. */
export interface AuthMembership {
  organizationId: string;
  organizationName: string;
  role: Role;
}

export interface AuthSession {
  user: AuthUser;
  memberships: AuthMembership[];
  /** The membership currently active for this session/token, if selected. */
  activeOrganizationId: string | null;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  /** Seconds until accessToken expiry, for client-side refresh scheduling. */
  expiresIn: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  session: AuthSession;
  tokens: AuthTokens;
}

export interface RegisterRequest {
  email: string;
  password: string;
  fullName: string;
  /** Optional invite token when joining an existing organization. */
  inviteToken?: string;
  /** Name for a brand-new organization when not joining via invite. */
  organizationName?: string;
}

export interface RegisterResponse {
  session: AuthSession;
  tokens: AuthTokens;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RefreshTokenResponse {
  tokens: AuthTokens;
}

/**
 * POST /auth/select-organization no longer re-issues tokens: Supabase Auth
 * (not this API) signs the access token, so it can't be re-signed with a
 * different embedded organization claim. This endpoint only validates that
 * the caller has an active membership in the requested organization; the
 * client is expected to send that organization id as `X-Organization-Id` on
 * every subsequent request (see TenantGuard) — the SDK already threads it
 * through per-call, not via the token.
 */
export interface SelectOrganizationResponse {
  session: AuthSession;
}

/**
 * Shape of the JWT access token as consumed by this API. Since auth moved
 * to Supabase, this token is issued by Supabase (verified against its
 * JWKS) rather than self-signed — `organizationId`/`role` are never
 * present in it; TenantGuard derives both per-request from the database
 * plus the `X-Organization-Id` header instead.
 */
export interface JwtPayload {
  sub: string; // user id
  email: string;
  organizationId?: string;
  role?: Role;
  iat?: number;
  exp?: number;
}
