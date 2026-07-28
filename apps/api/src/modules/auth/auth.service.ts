import type {
  AuthMembership,
  AuthSession,
  AuthTokens,
  LoginResponse,
  RegisterResponse,
  Role,
} from '@diagnostics/types';
import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

import { PrismaService } from '../../database/prisma.service';
import { MembershipsService } from '../memberships/memberships.service';
import { OrganizationsService } from '../organizations/organizations.service';

import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';
import type { JwtPayload } from './interfaces/jwt-payload.interface';

const PASSWORD_SALT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly organizationsService: OrganizationsService,
    private readonly membershipsService: MembershipsService,
  ) {}

  async register(dto: RegisterDto): Promise<RegisterResponse> {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, PASSWORD_SALT_ROUNDS);
    const user = await this.prisma.user.create({
      data: { email: dto.email, passwordHash, fullName: dto.fullName },
    });

    if (dto.inviteToken) {
      await this.membershipsService.acceptInvite(dto.inviteToken, user.id, dto.email);
    } else if (dto.organizationName) {
      await this.organizationsService.createWithOwner(dto.organizationName, user.id);
    } else {
      throw new ConflictException('Either inviteToken or organizationName is required to register');
    }

    const session = await this.buildSession(user.id);
    const tokens = this.issueTokensForSession(user.id, user.email, session);

    return { session, tokens };
  }

  async login(dto: LoginDto): Promise<LoginResponse> {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const session = await this.buildSession(user.id);
    const tokens = this.issueTokensForSession(user.id, user.email, session);

    return { session, tokens };
  }

  /** Re-issues tokens scoped to a specific organization the user belongs to. */
  async selectOrganization(
    userId: string,
    organizationId: string,
  ): Promise<{ session: AuthSession; tokens: AuthTokens }> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const session = await this.buildSession(userId, organizationId);

    if (session.activeOrganizationId !== organizationId) {
      throw new UnauthorizedException('No active membership in the requested organization');
    }

    const tokens = this.issueTokensForSession(userId, user.email, session);
    return { session, tokens };
  }

  async refresh(refreshToken: string): Promise<{ tokens: AuthTokens }> {
    let payload: JwtPayload;
    try {
      payload = this.jwtService.verify<JwtPayload>(refreshToken, {
        secret: this.configService.get<string>('jwt.refreshSecret'),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const tokens = this.signTokenPair(payload);
    return { tokens };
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

  private issueTokensForSession(userId: string, email: string, session: AuthSession): AuthTokens {
    const activeMembership = session.memberships.find(
      (m) => m.organizationId === session.activeOrganizationId,
    );

    const payload: JwtPayload = {
      sub: userId,
      email,
      organizationId: activeMembership?.organizationId,
      role: activeMembership?.role,
    };

    return this.signTokenPair(payload);
  }

  private signTokenPair(payload: JwtPayload): AuthTokens {
    // Strip prior iat/exp so re-signing (e.g. on refresh) doesn't reuse them.
    const { sub, email, organizationId, role } = payload;
    const cleanPayload: JwtPayload = { sub, email, organizationId, role };

    const accessTtl = this.configService.get<string>('jwt.accessTtl') ?? '900s';
    const refreshTtl = this.configService.get<string>('jwt.refreshTtl') ?? '30d';

    const accessToken = this.jwtService.sign(cleanPayload, {
      secret: this.configService.get<string>('jwt.accessSecret'),
      expiresIn: accessTtl,
    });
    const refreshToken = this.jwtService.sign(cleanPayload, {
      secret: this.configService.get<string>('jwt.refreshSecret'),
      expiresIn: refreshTtl,
    });

    return { accessToken, refreshToken, expiresIn: this.ttlToSeconds(accessTtl) };
  }

  private ttlToSeconds(ttl: string): number {
    const match = /^(\d+)(s|m|h|d)$/.exec(ttl);
    if (!match) return 900;
    const rawValue = match[1]!;
    const unit = match[2]!;
    const multiplier: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };
    return parseInt(rawValue, 10) * (multiplier[unit] ?? 1);
  }
}
