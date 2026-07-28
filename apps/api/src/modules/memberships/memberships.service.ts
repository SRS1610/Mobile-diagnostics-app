import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { RoleName } from '@prisma/client';

import { PrismaService } from '../../database/prisma.service';

export interface InviteMemberInput {
  email: string;
  role: RoleName;
}

@Injectable()
export class MembershipsService {
  constructor(private readonly prisma: PrismaService) {}

  async listForOrganization(organizationId: string) {
    return this.prisma.membership.findMany({
      where: { organizationId },
      include: { user: true, role: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  /** Creates a pending (userId-less) membership an invitee will claim on registration. */
  async invite(organizationId: string, input: InviteMemberInput) {
    const role = await this.prisma.role.findUniqueOrThrow({ where: { name: input.role } });

    return this.prisma.membership.create({
      data: {
        organizationId,
        roleId: role.id,
        status: 'INVITED',
        invitedEmail: input.email.toLowerCase(),
        invitedAt: new Date(),
      },
    });
  }

  /**
   * Called from AuthService.register when a RegisterDto carries an
   * inviteToken (the invited Membership's id — see register.dto.ts).
   */
  async acceptInvite(membershipId: string, userId: string, email: string): Promise<void> {
    const membership = await this.prisma.membership.findUnique({ where: { id: membershipId } });

    if (!membership || membership.status !== 'INVITED') {
      throw new NotFoundException('Invite not found or already used');
    }

    if (membership.invitedEmail?.toLowerCase() !== email.toLowerCase()) {
      throw new BadRequestException('Invite email does not match the registering email');
    }

    await this.prisma.membership.update({
      where: { id: membershipId },
      data: { userId, status: 'ACTIVE', joinedAt: new Date() },
    });
  }

  async updateRole(membershipId: string, role: RoleName) {
    const roleRecord = await this.prisma.role.findUniqueOrThrow({ where: { name: role } });
    return this.prisma.membership.update({
      where: { id: membershipId },
      data: { roleId: roleRecord.id },
    });
  }

  async suspend(membershipId: string) {
    return this.prisma.membership.update({
      where: { id: membershipId },
      data: { status: 'SUSPENDED' },
    });
  }

  async reactivate(membershipId: string) {
    return this.prisma.membership.update({
      where: { id: membershipId },
      data: { status: 'ACTIVE' },
    });
  }
}
