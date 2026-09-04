import type {
  AuthMembership,
  AuthSession,
  AuthTokens,
  LoginResponse,
  RegisterResponse,
  Role,
  SelectOrganizationResponse,
} from '@diagnostics/types';
import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';

import { PrismaService } from '../../database/prisma.service';
import { MembershipsService } from '../memberships/memberships.service';
import { OrganizationsService } from '../organizations/organizations.service';
import { SupabaseService } from '../supabase/supabase.service';

import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';

interface SupabaseSessionLike {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

/**
 * Credentials themselves — hashing, verification, session/token issuance —
 * are entirely Supabase Auth's job now (see SupabaseService). This service
 * only owns what's specific to this platform: mirroring a `public.users`
 * profile row keyed by the same id, and building the org/role-membership
 * view (AuthSession) that TenantGuard and the client apps need.
 */
@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly supabase: SupabaseService,
    private readonly organizationsService: OrganizationsService,
    private readonly membershipsService: MembershipsService,
  ) {}

  async register(dto: RegisterDto): Promise<RegisterResponse> {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const { data, error } = await this.supabase.admin.auth.admin.createUser({
      email: dto.email,
      password: dto.password,
      email_confirm: true,
    });
    if (error || !data.user) {
      throw new ConflictException(error?.message ?? 'Could not create account');
    }

    const user = await this.prisma.user.create({
      data: { id: data.user.id, email: dto.email, fullName: dto.fullName },
    });

    if (dto.inviteToken) {
      await this.membershipsService.acceptInvite(dto.inviteToken, user.id, dto.email);
    } else if (dto.organizationName) {
      await this.organizationsService.createWithOwner(dto.organizationName, user.id);
    } else {
      throw new ConflictException('Either inviteToken or organizationName is required to register');
    }

    return this.signInAndBuildResponse(dto.email, dto.password);
  }

  async login(dto: LoginDto): Promise<LoginResponse> {
    return this.signInAndBuildResponse(dto.email, dto.password);
  }

  /**
   * Validates the requested org is one the caller actively belongs to.
   * Doesn't re-issue tokens — see SelectOrganizationResponse's doc comment
   * in @diagnostics/types for why.
   */
  async selectOrganization(
    userId: string,
    organizationId: string,
  ): Promise<SelectOrganizationResponse> {
    const session = await this.buildSession(userId, organizationId);

    if (session.activeOrganizationId !== organizationId) {
      throw new UnauthorizedException('No active membership in the requested organization');
    }

    return { session };
  }

  async refresh(refreshToken: string): Promise<{ tokens: AuthTokens }> {
    const { data, error } = await this.supabase.anon.auth.refreshSession({
      refresh_token: refreshToken,
    });
    if (error || !data.session) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    return { tokens: this.mapTokens(data.session) };
  }

  private async signInAndBuildResponse(
    email: string,
    password: string,
  ): Promise<{ session: AuthSession; tokens: AuthTokens }> {
    const { data, error } = await this.supabase.anon.auth.signInWithPassword({ email, password });
    if (error || !data.session || !data.user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Supabase already verified the password; this is an app-level
    // activation gate (e.g. an org admin suspending a member) layered on
    // top, not a second credential check.
    const profile = await this.prisma.user.findUnique({ where: { id: data.user.id } });
    if (!profile || !profile.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const session = await this.buildSession(data.user.id);
    return { session, tokens: this.mapTokens(data.session) };
  }

  private async buildSession(
    userId: string,
    preferredOrganizationId?: string,
  ): Promise<AuthSession> {
    const [user, memberships] = await Promise.all([
      this.prisma.user.findUniqueOrThrow({ where: { id: userId } }),
      this.prisma.membership.findMany({
        where: { userId, status: 'ACTIVE' },
        include: { organization: true, role: true },
      }),
    ]);

    const authMemberships: AuthMembership[] = memberships.map((m) => ({
      organizationId: m.organizationId,
      organizationName: m.organization.name,
      role: m.role.name as unknown as Role,
    }));

    const activeOrganizationId =
      memberships.find((m) => m.organizationId === preferredOrganizationId)?.organizationId ??
      (authMemberships.length === 1 ? (authMemberships[0]?.organizationId ?? null) : null);

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        isActive: user.isActive,
        createdAt: user.createdAt.toISOString(),
      },
      memberships: authMemberships,
      activeOrganizationId,
    };
  }

  private mapTokens(session: SupabaseSessionLike): AuthTokens {
    return {
      accessToken: session.access_token,
      refreshToken: session.refresh_token,
      expiresIn: session.expires_in,
    };
  }
}
