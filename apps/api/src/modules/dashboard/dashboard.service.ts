import { Injectable } from '@nestjs/common';
import { ReviewStatus } from '@prisma/client';

import { PrismaService } from '../../database/prisma.service';
import { deviceWithModelInclude } from '../../database/prisma.types';

const RECENT_SESSIONS_LIMIT = 10;

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary(organizationId: string) {
    const [
      sessionsByStatus,
      pendingReviewCount,
      totalDevices,
      confidenceAggregate,
      defectBreakdown,
      recentSessions,
    ] = await Promise.all([
      this.prisma.diagnosticSession.groupBy({
        by: ['status'],
        where: { organizationId },
        _count: { _all: true },
      }),
      this.prisma.gradingResult.count({
        where: { organizationId, reviewStatus: ReviewStatus.PENDING },
      }),
      this.prisma.device.count({ where: { organizationId } }),
      this.prisma.aIPrediction.aggregate({
        where: { organizationId },
        _avg: { confidence: true },
      }),
      this.prisma.detectedDefect.groupBy({
        by: ['defectType'],
        where: { organizationId, dismissedByReviewer: false },
        _count: { _all: true },
      }),
      this.prisma.diagnosticSession.findMany({
        where: { organizationId },
        include: { device: { include: deviceWithModelInclude } },
        orderBy: { createdAt: 'desc' },
        take: RECENT_SESSIONS_LIMIT,
      }),
    ]);

    return {
      sessionsByStatus: Object.fromEntries(
        sessionsByStatus.map((row) => [row.status, row._count._all]),
      ),
      pendingReviewCount,
      totalDevices,
      averageAiConfidence: confidenceAggregate._avg.confidence ?? null,
      defectTypeBreakdown: Object.fromEntries(
        defectBreakdown.map((row) => [row.defectType, row._count._all]),
      ),
      recentSessions,
    };
  }
}
