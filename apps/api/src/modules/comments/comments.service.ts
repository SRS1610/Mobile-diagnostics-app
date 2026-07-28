import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { CommentEntityType } from '@prisma/client';

import { PrismaService } from '../../database/prisma.service';

export interface CreateCommentInput {
  entityType: CommentEntityType;
  entityId: string;
  body: string;
}

@Injectable()
export class CommentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(organizationId: string, authorMembershipId: string, input: CreateCommentInput) {
    return this.prisma.comment.create({
      data: {
        organizationId,
        authorMembershipId,
        entityType: input.entityType,
        entityId: input.entityId,
        body: input.body,
      },
      include: { authorMembership: { include: { user: true } } },
    });
  }

  async findForEntity(organizationId: string, entityType: CommentEntityType, entityId: string) {
    return this.prisma.comment.findMany({
      where: { organizationId, entityType, entityId },
      include: { authorMembership: { include: { user: true } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  async remove(organizationId: string, id: string, requesterMembershipId: string) {
    const comment = await this.prisma.comment.findFirst({ where: { id, organizationId } });
    if (!comment) {
      throw new NotFoundException(`Comment ${id} not found`);
    }
    if (comment.authorMembershipId !== requesterMembershipId) {
      throw new ForbiddenException('Only the comment author can delete this comment');
    }

    await this.prisma.comment.delete({ where: { id } });
  }
}
