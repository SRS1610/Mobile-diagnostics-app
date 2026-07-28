'use client';

import type { RetrainingJob } from '@diagnostics/types';
import { useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';

import { DataTable } from '../../components/table/data-table';
import { api, getStoredOrganizationId } from '../../lib/api';

const columns: ColumnDef<RetrainingJob, unknown>[] = [
  { header: 'Status', accessorKey: 'status' },
  { header: 'Base Model Version', accessorKey: 'baseModelVersionId' },
  { header: 'Feedback Samples', accessorKey: 'feedbackSampleCount' },
  {
    header: 'Created',
    accessorFn: (row) => new Date(row.createdAt).toLocaleString(),
  },
];

export default function RetrainingJobsPage() {
  const organizationId = getStoredOrganizationId();

  const jobsQuery = useQuery({
    queryKey: ['retraining-jobs', organizationId],
    queryFn: () => api.retrainingJobs.list(organizationId!, { pageSize: 25 }),
    enabled: Boolean(organizationId),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Retraining Jobs</h1>
        <p className="text-muted-foreground">
          Model retraining runs fed by accumulated reviewer feedback. Job execution is owned by an
          external ML pipeline — this view is bookkeeping only.
        </p>
      </div>
      <DataTable
        columns={columns}
        data={jobsQuery.data?.items ?? []}
        isLoading={jobsQuery.isLoading}
        emptyMessage="No retraining jobs queued yet."
      />
    </div>
  );
}
