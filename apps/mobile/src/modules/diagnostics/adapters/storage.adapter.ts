import AsyncStorage from '@react-native-async-storage/async-storage';

const PENDING_RESULTS_KEY = 'diagnostics.pendingTestResults';

/** One not-yet-synced test submission, queued while the device is offline. */
export interface PendingTestSubmission {
  id: string;
  category: 'HARDWARE' | 'BUTTON' | 'SENSOR' | 'CONNECTIVITY';
  sessionId: string;
  payload: Record<string, unknown>;
  queuedAt: string;
}

/**
 * Technicians often run diagnostics in signal-dead areas (warehouses,
 * basements). This queues submitted results locally so nothing is lost, and
 * the sync-status screen (screens/sync-status.screen.tsx) flushes the queue
 * once connectivity returns.
 */
export class LocalDiagnosticsStorage {
  async loadPending(): Promise<PendingTestSubmission[]> {
    const raw = await AsyncStorage.getItem(PENDING_RESULTS_KEY);
    return raw ? (JSON.parse(raw) as PendingTestSubmission[]) : [];
  }

  async enqueue(submission: PendingTestSubmission): Promise<void> {
    const pending = await this.loadPending();
    pending.push(submission);
    await AsyncStorage.setItem(PENDING_RESULTS_KEY, JSON.stringify(pending));
  }

  async remove(id: string): Promise<void> {
    const pending = await this.loadPending();
    await AsyncStorage.setItem(
      PENDING_RESULTS_KEY,
      JSON.stringify(pending.filter((item) => item.id !== id)),
    );
  }

  async clear(): Promise<void> {
    await AsyncStorage.removeItem(PENDING_RESULTS_KEY);
  }
}

export const localDiagnosticsStorage = new LocalDiagnosticsStorage();
