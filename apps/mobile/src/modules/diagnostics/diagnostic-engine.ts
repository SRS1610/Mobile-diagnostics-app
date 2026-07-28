import { api } from '../../lib/api';

import { localDiagnosticsStorage } from './adapters/storage.adapter';
import { testRegistry } from './test-registry';
import type { TestCategory, TestRunResult } from './types';

export interface SubmitTestResultInput {
  organizationId: string;
  sessionId: string;
  category: TestCategory;
  testKey: string;
  executionMode: 'AUTOMATED' | 'MANUAL' | 'HYBRID';
  result: TestRunResult;
  startedAt: string;
  operatorConfirmed?: boolean;
}

/**
 * The single place that turns a TestRunResult (produced by any adapter,
 * regardless of kind) into a backend submission, and falls back to local
 * queueing when the network call fails. Screens never call the SDK's
 * test-submission endpoints directly — they go through this so offline
 * handling and category routing stay in one place.
 */
export class DiagnosticEngine {
  async submitResult(input: SubmitTestResultInput): Promise<{ synced: boolean }> {
    const basePayload = {
      sessionId: input.sessionId,
      testKey: input.testKey,
      executionMode: input.executionMode,
      status: input.result.status === 'UNSUPPORTED' ? 'UNSUPPORTED' : input.result.status,
      metadata: input.result.metadata,
      operatorConfirmed: input.operatorConfirmed,
      startedAt: input.startedAt,
      completedAt: new Date().toISOString(),
    } as const;

    try {
      switch (input.category) {
        case 'HARDWARE':
          await api.hardwareTests.submit(input.organizationId, {
            ...basePayload,
            measuredValue: input.result.measuredValue,
          });
          break;
        case 'BUTTON':
          await api.buttonTests.submit(input.organizationId, {
            ...basePayload,
            pressCount: input.result.measuredValue,
          });
          break;
        case 'SENSOR':
          await api.sensorTests.submit(input.organizationId, {
            ...basePayload,
            measuredValue: input.result.measuredValue,
          });
          break;
        case 'CONNECTIVITY':
          await api.connectivityTests.submit(input.organizationId, {
            ...basePayload,
            measuredValue: input.result.measuredValue,
          });
          break;
      }
      return { synced: true };
    } catch {
      await localDiagnosticsStorage.enqueue({
        id: `${input.sessionId}-${input.testKey}-${Date.now()}`,
        category: input.category,
        sessionId: input.sessionId,
        payload: { ...basePayload, organizationId: input.organizationId },
        queuedAt: new Date().toISOString(),
      });
      return { synced: false };
    }
  }

  /** Looks up an adapter's registered category — used to route a run/confirm result to the right endpoint. */
  categoryFor(testKey: string): TestCategory | undefined {
    return testRegistry.get(testKey)?.category;
  }
}

export const diagnosticEngine = new DiagnosticEngine();
