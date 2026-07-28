import type { AuthMembership, AuthTokens, AuthUser } from '@diagnostics/types';
import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

const ACCESS_TOKEN_KEY = 'diagnostics.accessToken';
const REFRESH_TOKEN_KEY = 'diagnostics.refreshToken';

interface SessionState {
  user: AuthUser | null;
  memberships: AuthMembership[];
  activeOrganizationId: string | null;
  accessToken: string | null;
  refreshToken: string | null;
  /** True until hydrate() has resolved once at app startup. */
  isHydrating: boolean;

  hydrate: () => Promise<void>;
  setSession: (input: {
    user: AuthUser;
    memberships: AuthMembership[];
    activeOrganizationId: string | null;
    tokens: AuthTokens;
  }) => Promise<void>;
  setActiveOrganization: (organizationId: string, tokens: AuthTokens) => Promise<void>;
  clear: () => Promise<void>;
}

/**
 * Auth/session state, persisted to SecureStore (Android Keystore-backed).
 * This is the single source of truth apps/mobile/src/lib/api.ts reads from
 * when attaching the bearer token to outgoing requests.
 */
export const useSessionStore = create<SessionState>((set) => ({
  user: null,
  memberships: [],
  activeOrganizationId: null,
  accessToken: null,
  refreshToken: null,
  isHydrating: true,

  hydrate: async () => {
    const [accessToken, refreshToken] = await Promise.all([
      SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
    ]);
    set({ accessToken, refreshToken, isHydrating: false });
  },

  setSession: async ({ user, memberships, activeOrganizationId, tokens }) => {
    await Promise.all([
      SecureStore.setItemAsync(ACCESS_TOKEN_KEY, tokens.accessToken),
      SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken),
    ]);
    set({
      user,
      memberships,
      activeOrganizationId,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
  },

  setActiveOrganization: async (organizationId, tokens) => {
    await Promise.all([
      SecureStore.setItemAsync(ACCESS_TOKEN_KEY, tokens.accessToken),
      SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken),
    ]);
    set({
      activeOrganizationId: organizationId,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
  },

  clear: async () => {
    await Promise.all([
      SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
    ]);
    set({
      user: null,
      memberships: [],
      activeOrganizationId: null,
      accessToken: null,
      refreshToken: null,
    });
  },
}));

// Kept for call sites that only need a synchronous read (e.g. the SDK's
// getAccessToken callback) without subscribing to store updates.
export const getStoredAccessToken = (): string | null => useSessionStore.getState().accessToken;
