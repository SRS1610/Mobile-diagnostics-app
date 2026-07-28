'use client';

import type { CosmeticInspectionListItem } from '@diagnostics/sdk';
import { useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { useRouter } from 'next/navigation';

import { DataTable } from '../../components/table/data-table';
import { api, getStoredOrganizationId } from '../../lib/api';

const columns: ColumnDef<CosmeticInspectionListItem, unknown>[] = [
  {
    header: 'Device',
    accessorFn: (row) =>
      `${row.captureSet.session.device.deviceModel.manufacturer} ${row.captureSet.session.device.deviceModel.modelName}`,
  },
  {
    header: 'AI Suggested Grade',
    accessorFn: (row) => row.aiPrediction?.suggestedGrade ?? '—',
  },
  {
    header: 'Confidence',
    accessorFn: (row) =>
      row.aiPrediction ? `${Math.round(row.aiPrediction.confidence * 100)}%` : '—',
  },
  {
    header: 'Submitted',
    accessorFn: (row) => new Date(row.createdAt).toLocaleString(),
  },
];

export default function ReviewQueuePage() {
  const router = useRouter();
  const organizationId = getStoredOrganizationId();

  const queueQuery = useQuery({
    queryKey: ['review-queue', organizationId],
    queryFn: () => api.cosmeticInspections.list(organizationId!, { pageSize: 25 }),
    enabled: Boolean(organizationId),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Review Queue</h1>
        <p className="text-muted-foreground">
          Cosmetic inspections whose AI confidence fell below the review threshold.
        </p>
      </div>
      <DataTable
        columns={columns}
        data={queueQuery.data?.items ?? []}
        isLoading={queueQuery.isLoading}
        emptyMessage="Nothing needs review right now."
        onRowClick={(row) => router.push(`/review-queue/${row.id}`)}
      />
    </div>
  );
}
