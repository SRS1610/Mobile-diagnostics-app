import { Injectable, NotFoundException } from '@nestjs/common';
import { RoleName } from '@prisma/client';

import { PrismaService } from '../../database/prisma.service';

export interface UpdateOrganizationSettingsInput {
  lowConfidenceReviewThreshold?: number;
  requireReviewBeforeFinalization?: boolean;
  defaultGradingRulesetVersion?: string;
}

@Injectable()
export class OrganizationsService {
  constructor(private readonly prisma: PrismaService) {}

  async findByIdOrThrow(organizationId: string) {
    const organization = await this.prisma.organization.findUnique({
      where: { id: organizationId },
      include: { settings: true },
    });

    if (!organization) {
      throw new NotFoundException(`Organization ${organizationId} not found`);
    }

    return organization;
  }

  async getSettings(organizationId: string) {
    const settings = await this.prisma.organizationSettings.findUnique({
      where: { organizationId },
    });
    if (!settings) {
      throw new NotFoundException(`Settings for organization ${organizationId} not found`);
    }
    return settings;
  }

  async updateSettings(organizationId: string, input: UpdateOrganizationSettingsInput) {
    return this.prisma.organizationSettings.update({
      where: { organizationId },
      data: input,
    });
  }

  /**
   * Creates a brand-new organization with default settings and makes
   * `ownerUserId` its first ORG_ADMIN. Used by AuthService during
   * registration when no invite token is supplied.
   */
  async createWithOwner(name: string, ownerUserId: string) {
    const slug = await this.generateUniqueSlug(name);
    const orgAdminRole = await this.prisma.role.findUniqueOrThrow({
      where: { name: RoleName.ORG_ADMIN },
    });

    return this.prisma.organization.create({
      data: {
        name,
        slug,
        settings: { create: {} },
        memberships: {
          create: {
            userId: ownerUserId,
            roleId: orgAdminRole.id,
            status: 'ACTIVE',
            joinedAt: new Date(),
          },
        },
      },
      include: { settings: true },
    });
  }

  private async generateUniqueSlug(name: string): Promise<string> {
    const base = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    let candidate = base;
    let suffix = 0;

    // Small bounded loop — collisions are rare in practice (org names are
    // rarely identical across the whole platform).
    while (await this.prisma.organization.findUnique({ where: { slug: candidate } })) {
      suffix += 1;
      candidate = `${base}-${suffix}`;
    }

    return candidate;
  }
}
