import { Injectable, NotFoundException } from '@nestjs/common';
import { ImagePose } from '@prisma/client';

import { PrismaService } from '../../database/prisma.service';
import { StorageService } from '../storage/storage.service';

import type { RegisterImageDto } from './dto/register-image.dto';

const ALL_REQUIRED_POSES = Object.values(ImagePose);

export interface RequestImageUploadUrlInput {
  sessionId: string;
  fileName: string;
  contentType: string;
}

@Injectable()
export class ImageCaptureService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: StorageService,
  ) {}

  /** Returns the in-progress capture set for a session, creating one on first use. */
  async getOrCreateCaptureSet(organizationId: string, sessionId: string) {
    const session = await this.prisma.diagnosticSession.findFirst({
      where: { id: sessionId, organizationId },
      select: { id: true },
    });
    if (!session) {
      throw new NotFoundException(`Diagnostic session ${sessionId} not found`);
    }

    const existing = await this.prisma.imageCaptureSet.findFirst({
      where: { organizationId, sessionId, isComplete: false },
      orderBy: { createdAt: 'desc' },
    });
    if (existing) {
      return existing;
    }

    return this.prisma.imageCaptureSet.create({
      data: {
        organizationId,
        sessionId,
        requiredPoses: ALL_REQUIRED_POSES,
        capturedPoses: [],
      },
    });
  }

  async requestUploadUrl(organizationId: string, input: RequestImageUploadUrlInput) {
    const captureSet = await this.getOrCreateCaptureSet(organizationId, input.sessionId);

    const { uploadUrl, storageKey, expiresInSeconds } = await this.storageService.createUploadUrl({
      fileName: input.fileName,
      contentType: input.contentType,
      category: `cosmetic-images/${organizationId}/${input.sessionId}`,
    });

    return { captureSetId: captureSet.id, uploadUrl, storageKey, expiresInSeconds };
  }

  async registerImage(organizationId: string, dto: RegisterImageDto) {
    const captureSet = await this.prisma.imageCaptureSet.findFirst({
      where: { id: dto.captureSetId, organizationId },
    });
    if (!captureSet) {
      throw new NotFoundException(`Capture set ${dto.captureSetId} not found`);
    }

    const image = await this.prisma.cosmeticImage.create({
      data: {
        organizationId,
        captureSetId: dto.captureSetId,
        pose: dto.pose,
        storageKey: dto.storageKey,
        url: this.storageService.getPublicUrl(dto.storageKey),
        width: dto.width,
        height: dto.height,
        capturedAt: new Date(dto.capturedAt),
      },
    });

    const capturedPoses = captureSet.capturedPoses.includes(dto.pose)
      ? captureSet.capturedPoses
      : [...captureSet.capturedPoses, dto.pose];
    const isComplete = captureSet.requiredPoses.every((pose) => capturedPoses.includes(pose));

    await this.prisma.imageCaptureSet.update({
      where: { id: captureSet.id },
      data: { capturedPoses, isComplete },
    });

    return image;
  }

  async findCaptureSet(organizationId: string, captureSetId: string) {
    const captureSet = await this.prisma.imageCaptureSet.findFirst({
      where: { id: captureSetId, organizationId },
      include: { images: true },
    });
    if (!captureSet) {
      throw new NotFoundException(`Capture set ${captureSetId} not found`);
    }
    return captureSet;
  }

  async findCaptureSetForSession(organizationId: string, sessionId: string) {
    const captureSet = await this.prisma.imageCaptureSet.findFirst({
      where: { organizationId, sessionId },
      orderBy: { createdAt: 'desc' },
      include: { images: true },
    });
    if (!captureSet) {
      throw new NotFoundException(`No capture set found for session ${sessionId}`);
    }
    return captureSet;
  }
}
