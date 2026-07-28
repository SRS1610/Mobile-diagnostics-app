import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

import { PrismaService } from '../../database/prisma.service';

import type { SubmitSensorTestDto } from './dto/submit-sensor-test.dto';

@Injectable()
export class SensorTestsService {
  constructor(private readonly prisma: PrismaService) {}

  async submit(organizationId: string, dto: SubmitSensorTestDto) {
    await this.assertSessionInOrg(organizationId, dto.sessionId);

    return this.prisma.sensorTestResult.create({
      data: {
        organizationId,
        sessionId: dto.sessionId,
        testKey: dto.testKey,
        executionMode: dto.executionMode,
        status: dto.status,
        measuredValue: dto.measuredValue ?? null,
        metadata: (dto.metadata ?? {}) as Prisma.InputJsonValue,
        operatorConfirmed: dto.operatorConfirmed ?? null,
        startedAt: new Date(dto.startedAt),
        completedAt: dto.completedAt ? new Date(dto.completedAt) : null,
      },
    });
  }

  async findForSession(organizationId: string, sessionId: string) {
    await this.assertSessionInOrg(organizationId, sessionId);

    return this.prisma.sensorTestResult.findMany({
      where: { organizationId, sessionId },
      orderBy: { startedAt: 'asc' },
    });
  }

  private async assertSessionInOrg(organizationId: string, sessionId: string): Promise<void> {
    const session = await this.prisma.diagnosticSession.findFirst({
      where: { id: sessionId, organizationId },
      select: { id: true },
    });

    if (!session) {
      throw new NotFoundException(`Diagnostic session ${sessionId} not found`);
    }
  }
}
