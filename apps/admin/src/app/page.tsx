'use client';

import { useQuery } from '@tanstack/react-query';

import { api, getStoredOrganizationId } from '../lib/api';

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}

export default function DashboardPage() {
  const organizationId = getStoredOrganizationId();

  const summaryQuery = useQuery({
    queryKey: ['dashboard-summary', organizationId],
    queryFn: () => api.dashboard.getSummary(organizationId!),
    enabled: Boolean(organizationId),
  });

  if (!organizationId) {
    return (
      <div className="rounded-lg border border-border bg-card p-6">
        <h1 className="text-xl font-semibold">No organization selected</h1>
        <p className="mt-2 text-muted-foreground">
          Set an active organization (e.g. via the browser console:{' '}
          <code>
            localStorage.setItem(&apos;diagnostics.admin.organizationId&apos;, &apos;...&apos;)
          </code>
          ) to load the dashboard.
        </p>
      </div>
    );
  }

  const summary = summaryQuery.data;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Devices" value={summary?.totalDevices ?? '—'} />
        <StatCard label="Pending Review" value={summary?.pendingReviewCount ?? '—'} />
        <StatCard
          label="Avg. AI Confidence"
          value={
            summary?.averageAiConfidence != null
              ? `${Math.round(summary.averageAiConfidence * 100)}%`
              : '—'
          }
        />
        <StatCard
          label="Sessions"
          value={
            summary
              ? Object.values(summary.sessionsByStatus).reduce((sum, count) => sum + count, 0)
              : '—'
          }
        />
      </div>

      {summary ? (
        <div className="rounded-lg border border-border bg-card p-5">
          <h2 className="text-lg font-medium">Sessions by Status</h2>
          <ul className="mt-3 space-y-1 text-sm">
            {Object.entries(summary.sessionsByStatus).map(([status, count]) => (
              <li key={status} className="flex justify-between text-muted-foreground">
                <span>{status}</span>
                <span className="font-medium text-foreground">{count}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
