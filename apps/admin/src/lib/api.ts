import { DiagnosticsSdk } from '@diagnostics/sdk';

const ACCESS_TOKEN_KEY = 'diagnostics.admin.accessToken';
const ORGANIZATION_ID_KEY = 'diagnostics.admin.organizationId';

/**
 * Minimal browser-storage token accessor. There is no admin sign-in screen
 * in this MVP's build order yet (Batch 17 only adds authenticated list/
 * detail pages) — for now a token is expected to be set manually (e.g. via
 * devtools, or a follow-up login page reusing @diagnostics/sdk's AuthApi
 * exactly like apps/mobile does) and this just reads it back out on every
 * request.
 */
function getStoredAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function setStoredAccessToken(token: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(ACCESS_TOKEN_KEY, token);
}

export function clearStoredAccessToken(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
}

/**
 * Same limitation as the token above: no org-switcher UI exists yet (the
 * mobile app's equivalent is OrgSelectScreen), so the active organization
 * is just read back from storage. Every admin page needs this, which is
 * why it lives in the shared foundation rather than one page.
 */
export function getStoredOrganizationId(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(ORGANIZATION_ID_KEY);
}

export function setStoredOrganizationId(organizationId: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(ORGANIZATION_ID_KEY, organizationId);
}

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3000/api/v1';

export const api = new DiagnosticsSdk({
  baseUrl,
  getAccessToken: getStoredAccessToken,
  onUnauthorized: () => {
    clearStoredAccessToken();
  },
});
