'use client';

import type { ModelStageValue } from '@diagnostics/sdk';
import type { ModelVersion } from '@diagnostics/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';

import { DataTable } from '../../components/table/data-table';
import { api, getStoredOrganizationId } from '../../lib/api';

const PROMOTABLE_STAGES: ModelStageValue[] = [
  'STAGING',
  'CANARY',
  'PRODUCTION',
  'DEPRECATED',
  'ARCHIVED',
];

export default function ModelVersionsPage() {
  const organizationId = getStoredOrganizationId();
  const queryClient = useQueryClient();

  const modelVersionsQuery = useQuery({
    queryKey: ['model-versions', organizationId],
    queryFn: () => api.modelVersions.list(organizationId!, { pageSize: 25 }),
    enabled: Boolean(organizationId),
  });

  const promoteMutation = useMutation({
    mutationFn: (input: { id: string; stage: ModelStageValue }) =>
      api.modelVersions.promote(organizationId!, input.id, input.stage),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['model-versions', organizationId] });
    },
  });

  const columns: ColumnDef<ModelVersion, unknown>[] = [
    { header: 'Name', accessorKey: 'name' },
    { header: 'Version', accessorKey: 'version' },
    { header: 'Stage', accessorKey: 'stage' },
    {
      header: 'Promote to',
      cell: ({ row }) => (
        <select
          className="rounded-md border border-border bg-background px-2 py-1 text-sm"
          value=""
          onChange={(event) => {
            const stage = event.target.value as ModelStageValue;
            if (stage) promoteMutation.mutate({ id: row.original.id, stage });
          }}
        >
          <option value="">Select stage…</option>
          {PROMOTABLE_STAGES.map((stage) => (
            <option key={stage} value={stage}>
              {stage}
            </option>
          ))}
        </select>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Model Versions</h1>
      <DataTable
        columns={columns}
        data={modelVersionsQuery.data?.items ?? []}
        isLoading={modelVersionsQuery.isLoading}
        emptyMessage="No model versions registered yet."
      />
    </div>
  );
}
