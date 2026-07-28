import type { PaginatedResponse, PaginationQuery, Report } from '@diagnostics/types';

import type { ApiClient } from './client';

export interface DashboardSummary {
  sessionsByStatus: Record<string, number>;
  pendingReviewCount: number;
  totalDevices: number;
  averageAiConfidence: number | null;
  defectTypeBreakdown: Record<string, number>;
  recentSessions: unknown[];
}

export class ReportsApi {
  constructor(private readonly client: ApiClient) {}

  list(organizationId: string, query?: PaginationQuery): Promise<PaginatedResponse<Report>> {
    return this.client.get('/reports', { organizationId, query: { ...query } });
  }

  getForSession(organizationId: string, sessionId: string): Promise<Report> {
    return this.client.get(`/reports/session/${sessionId}`, { organizationId });
  }

  generate(organizationId: string, sessionId: string): Promise<Report> {
    return this.client.post(`/reports/session/${sessionId}/generate`, undefined, {
      organizationId,
    });
  }

  finalize(organizationId: string, sessionId: string): Promise<Report> {
    return this.client.post(`/reports/session/${sessionId}/finalize`, undefined, {
      organizationId,
    });
  }
}

export class DashboardApi {
  constructor(private readonly client: ApiClient) {}

  getSummary(organizationId: string): Promise<DashboardSummary> {
    return this.client.get('/dashboard/summary', { organizationId });
  }
}
