import type { GradingLevel, ReportSummary, SessionStatus } from '@diagnostics/types';
import { Injectable, NotFoundException } from '@nestjs/common';
import { ReportStatus, TestStatus, type Prisma } from '@prisma/client';

import type { PaginationDto } from '../../common/dto/pagination.dto';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Builds a fresh ReportSummary snapshot from current session/test/grading state. */
  private async buildSummary(organizationId: string, sessionId: string): Promise<ReportSummary> {
    const session = await this.prisma.diagnosticSession.findFirst({
      where: { id: sessionId, organizationId },
      include: { device: { include: { deviceModel: true } } },
    });
    if (!session) {
      throw new NotFoundException(`Diagnostic session ${sessionId} not found`);
    }

    const countByStatus = async (delegate: {
      count: (args: { where: Record<string, unknown> }) => Promise<number>;
    }) => {
      const [total, passed, failed] = await Promise.all([
        delegate.count({ where: { organizationId, sessionId } }),
        delegate.count({ where: { organizationId, sessionId, status: TestStatus.PASSED } }),
        delegate.count({ where: { organizationId, sessionId, status: TestStatus.FAILED } }),
      ]);
      return { totalTests: total, passedTests: passed, failedTests: failed };
    };

    const [hardware, buttons, sensors, connectivity, gradingResult] = await Promise.all([
      countByStatus(this.prisma.hardwareTestResult),
      countByStatus(this.prisma.buttonTestResult),
      countByStatus(this.prisma.sensorTestResult),
      countByStatus(this.prisma.connectivityTestResult),
      this.prisma.gradingResult.findFirst({ where: { organizationId, sessionId } }),
    ]);

    let cosmetic: ReportSummary['cosmetic'] = null;
    if (gradingResult) {
      const defectCounts = await this.prisma.detectedDefect.groupBy({
        by: ['defectType'],
        where: {
          organizationId,
          dismissedByReviewer: false,
          inspection: { captureSet: { sessionId } },
        },
        _count: { _all: true },
      });

      cosmetic = {
        // Prisma's generated GradingLevel/SessionStatus enums and
        // @diagnostics/types' enums are separately-declared with identical
        // string values (Prisma can't import from the TS package) —
        // bridged with type-level casts.
        finalGrade: gradingResult.finalGrade as unknown as GradingLevel,
        aiSuggestedGrade: gradingResult.aiSuggestedGrade as unknown as GradingLevel,
        aiConfidence: gradingResult.aiConfidence,
        wasOverridden: gradingResult.wasOverridden,
        defectCounts: Object.fromEntries(
          defectCounts.map((row) => [row.defectType, row._count._all]),
        ),
      };
    }

    return {
      sessionId: session.id,
      sessionStatus: session.status as unknown as SessionStatus,
      device: {
        manufacturer: session.device.deviceModel.manufacturer,
        modelName: session.device.deviceModel.modelName,
        serialNumber: session.device.serialNumber,
        imei: session.device.imei,
      },
      hardware,
      buttons,
      sensorsAndConnectivity: {
        totalTests: sensors.totalTests + connectivity.totalTests,
        passedTests: sensors.passedTests + connectivity.passedTests,
        failedTests: sensors.failedTests + connectivity.failedTests,
      },
      cosmetic,
      generatedAt: new Date().toISOString(),
    };
  }

  /** Creates or refreshes the DRAFT report snapshot for a session. */
  async generate(organizationId: string, sessionId: string) {
    const summary = await this.buildSummary(organizationId, sessionId);

    return this.prisma.report.upsert({
      where: { sessionId },
      create: {
        organizationId,
        sessionId,
        status: ReportStatus.DRAFT,
        summary: summary as unknown as Prisma.InputJsonValue,
      },
      update: {
        summary: summary as unknown as Prisma.InputJsonValue,
      },
    });
  }

  /** Locks in a fresh summary as the finalized, immutable report. */
  async finalize(organizationId: string, sessionId: string, finalizedByMembershipId: string) {
    const summary = await this.buildSummary(organizationId, sessionId);

    return this.prisma.report.upsert({
      where: { sessionId },
      create: {
        organizationId,
        sessionId,
        status: ReportStatus.FINALIZED,
        summary: summary as unknown as Prisma.InputJsonValue,
        finalizedByMembershipId,
        finalizedAt: new Date(),
      },
      update: {
        status: ReportStatus.FINALIZED,
        summary: summary as unknown as Prisma.InputJsonValue,
        finalizedByMembershipId,
        finalizedAt: new Date(),
      },
    });
  }

  async findForSession(organizationId: string, sessionId: string) {
    const report = await this.prisma.report.findFirst({ where: { organizationId, sessionId } });
    if (!report) {
      throw new NotFoundException(`No report found for session ${sessionId}`);
    }
    return report;
  }

  async findAll(organizationId: string, pagination: PaginationDto) {
    const where = { organizationId };
    const [items, totalItems] = await Promise.all([
      this.prisma.report.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.take,
      }),
      this.prisma.report.count({ where }),
    ]);

    return {
      items,
      meta: {
        page: pagination.page,
        pageSize: pagination.pageSize,
        totalItems,
        totalPages: Math.ceil(totalItems / pagination.pageSize),
      },
    };
  }

  async findOneOrThrow(organizationId: string, id: string) {
    const report = await this.prisma.report.findFirst({ where: { id, organizationId } });
    if (!report) {
      throw new NotFoundException(`Report ${id} not found`);
    }
    return report;
  }
}
