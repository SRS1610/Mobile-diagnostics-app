'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { api, getStoredOrganizationId } from '../../lib/api';

export default function SettingsPage() {
  const organizationId = getStoredOrganizationId();
  const queryClient = useQueryClient();

  const organizationQuery = useQuery({
    queryKey: ['organization', organizationId],
    queryFn: () => api.organizations.getCurrent(organizationId!),
    enabled: Boolean(organizationId),
  });

  const [threshold, setThreshold] = useState(0.75);
  const [requireReview, setRequireReview] = useState(true);

  useEffect(() => {
    if (organizationQuery.data?.settings) {
      setThreshold(organizationQuery.data.settings.lowConfidenceReviewThreshold);
      setRequireReview(organizationQuery.data.settings.requireReviewBeforeFinalization);
    }
  }, [organizationQuery.data]);

  const updateSettingsMutation = useMutation({
    mutationFn: () =>
      api.organizations.updateSettings(organizationId!, {
        lowConfidenceReviewThreshold: threshold,
        requireReviewBeforeFinalization: requireReview,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organization', organizationId] });
    },
  });

  if (!organizationId) {
    return <p className="text-muted-foreground">No organization selected.</p>;
  }

  const organization = organizationQuery.data;

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-muted-foreground">{organization?.name}</p>
      </div>

      <div className="space-y-4 rounded-lg border border-border bg-card p-5">
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="threshold">
            Low-confidence review threshold
          </label>
          <input
            id="threshold"
            type="number"
            min={0}
            max={1}
            step={0.05}
            value={threshold}
            onChange={(event) => setThreshold(Number(event.target.value))}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            AI predictions below this confidence (0-1) are routed to the review queue.
          </p>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={requireReview}
            onChange={(event) => setRequireReview(event.target.checked)}
          />
          Require reviewer approval before a report can be finalized
        </label>

        <button
          type="button"
          disabled={updateSettingsMutation.isPending}
          onClick={() => updateSettingsMutation.mutate()}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
        >
          Save Settings
        </button>
      </div>
    </div>
  );
}
