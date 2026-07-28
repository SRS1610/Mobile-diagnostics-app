'use client';

import { useQuery } from '@tanstack/react-query';
import { use } from 'react';

import { api, getStoredOrganizationId } from '../../../lib/api';

function TestResultList({
  title,
  results,
}: {
  title: string;
  results: Array<{ id: string; testKey: string; status: string; executionMode: string }>;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <h2 className="text-lg font-medium">{title}</h2>
      {results.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">No results submitted yet.</p>
      ) : (
        <ul className="mt-3 divide-y divide-border text-sm">
          {results.map((result) => (
            <li key={result.id} className="flex items-center justify-between py-2">
              <span>{result.testKey}</span>
              <span className="flex items-center gap-2 text-muted-foreground">
                {result.executionMode}
                <span
                  className={
                    result.status === 'PASSED'
                      ? 'font-medium text-success'
                      : result.status === 'FAILED'
                        ? 'font-medium text-destructive'
                        : 'font-medium'
                  }
                >
                  {result.status}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function SessionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const organizationId = getStoredOrganizationId();

  const sessionQuery = useQuery({
    queryKey: ['session', organizationId, id],
    queryFn: () => api.diagnosticSessions.getById(organizationId!, id),
    enabled: Boolean(organizationId),
  });

  const session = sessionQuery.data;
  if (!session) {
    return <p className="text-muted-foreground">Loading…</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">
          {session.device.deviceModel.manufacturer} {session.device.deviceModel.modelName}
        </h1>
        <p className="text-muted-foreground">
          Status: {session.status} · Serial {session.device.serialNumber ?? '—'}
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <TestResultList title="Hardware Tests" results={session.hardwareTests} />
        <TestResultList title="Button Tests" results={session.buttonTests} />
        <TestResultList title="Sensor Tests" results={session.sensorTests} />
        <TestResultList title="Connectivity Tests" results={session.connectivityTests} />
      </div>
    </div>
  );
}
