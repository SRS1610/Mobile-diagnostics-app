import { DiagnosticsSdk } from '@diagnostics/sdk';

import { useSessionStore } from '../store/session.store';

const baseUrl = process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:3000/api/v1';

/**
 * Single SDK instance for the whole app. Token storage/refresh lives in
 * session.store.ts — this file only wires the SDK's storage-agnostic hooks
 * to that store, per @diagnostics/sdk's design (see packages/sdk/src/client.ts).
 */
export const api = new DiagnosticsSdk({
  baseUrl,
  getAccessToken: () => useSessionStore.getState().accessToken,
  onUnauthorized: async () => {
    await useSessionStore.getState().clear();
  },
});
