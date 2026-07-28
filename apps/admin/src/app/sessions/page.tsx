'use client';

import type { DiagnosticSessionWithTests } from '@diagnostics/sdk';
import { useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { useRouter } from 'next/navigation';

import { DataTable } from '../../components/table/data-table';
import { api, getStoredOrganizationId } from '../../lib/api';

const columns: ColumnDef<DiagnosticSessionWithTests, unknown>[] = [
  {
    header: 'Device',
    accessorFn: (row) =>
      `${row.device.deviceModel.manufacturer} ${row.device.deviceModel.modelName}`,
  },
  {
    header: 'Serial / IMEI',
    accessorFn: (row) => row.device.serialNumber ?? row.device.imei ?? '—',
  },
  { header: 'Status', accessorKey: 'status' },
  {
    header: 'Created',
    accessorFn: (row) => new Date(row.createdAt).toLocaleString(),
  },
];

export default function SessionsPage() {
  const router = useRouter();
  const organizationId = getStoredOrganizationId();

  const sessionsQuery = useQuery({
    queryKey: ['sessions', organizationId],
    queryFn: () => api.diagnosticSessions.list(organizationId!, { pageSize: 25 }),
    enabled: Boolean(organizationId),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Diagnostic Sessions</h1>
      <DataTable
        columns={columns}
        data={sessionsQuery.data?.items ?? []}
        isLoading={sessionsQuery.isLoading}
        emptyMessage="No sessions yet."
        onRowClick={(row) => router.push(`/sessions/${row.id}`)}
      />
    </div>
  );
}
