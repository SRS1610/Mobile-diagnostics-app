'use client';

import type { Report } from '@diagnostics/types';
import { useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';

import { DataTable } from '../../components/table/data-table';
import { api, getStoredOrganizationId } from '../../lib/api';

const columns: ColumnDef<Report, unknown>[] = [
  {
    header: 'Device',
    accessorFn: (row) => `${row.summary.device.manufacturer} ${row.summary.device.modelName}`,
  },
  {
    header: 'Grade',
    accessorFn: (row) => row.summary.cosmetic?.finalGrade ?? '—',
  },
  { header: 'Status', accessorKey: 'status' },
  {
    header: 'Generated',
    accessorFn: (row) => new Date(row.summary.generatedAt).toLocaleString(),
  },
];

export default function ReportsPage() {
  const organizationId = getStoredOrganizationId();

  const reportsQuery = useQuery({
    queryKey: ['reports', organizationId],
    queryFn: () => api.reports.list(organizationId!, { pageSize: 25 }),
    enabled: Boolean(organizationId),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Reports</h1>
      <DataTable
        columns={columns}
        data={reportsQuery.data?.items ?? []}
        isLoading={reportsQuery.isLoading}
        emptyMessage="No reports generated yet."
      />
    </div>
  );
}
