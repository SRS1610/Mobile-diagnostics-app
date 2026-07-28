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

/** Shape encoded into the signed JWT access token. */
export interface JwtPayload {
  sub: string; // user id
  email: string;
  /** Present once an organization context has been selected. */
  organizationId?: string;
  role?: Role;
  iat?: number;
  exp?: number;
}
