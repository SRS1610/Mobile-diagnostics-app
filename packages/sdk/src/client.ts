import type { ApiErrorBody } from '@diagnostics/types';

export interface ApiClientConfig {
  /** e.g. "http://localhost:3000/api/v1" — include the version prefix. */
  baseUrl: string;
  /**
   * Supplies the current access token. Left storage-agnostic on purpose —
   * apps/mobile reads from SecureStore, apps/admin reads from an httpOnly
   * cookie/session, and neither belongs inside this shared package.
   */
  getAccessToken?: () => string | null | Promise<string | null>;
  /** Called on a 401 response so the host app can redirect to sign-in / attempt a refresh. */
  onUnauthorized?: () => void | Promise<void>;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE' | 'PUT';
  body?: unknown;
  query?: Record<string, unknown>;
  /** Defaults to true — set false for endpoints that don't require a bearer token (e.g. login). */
  auth?: boolean;
  /** Organization to scope this request to, sent as X-Organization-Id (see TenantGuard). */
  organizationId?: string;
}

export class ApiClientError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly details?: ApiErrorBody['details'],
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

function buildQueryString(query?: RequestOptions['query']): string {
  if (!query) return '';
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

/**
 * Thin typed wrapper over fetch, shared by every *Api class in this
 * package. Kept dependency-free (no axios) so it works unmodified in
 * React Native, Next.js (server and client), and plain Node.
 */
export class ApiClient {
  constructor(private readonly config: ApiClientConfig) {}

  async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { method = 'GET', body, query, auth = true, organizationId } = options;

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };

    if (auth && this.config.getAccessToken) {
      const token = await this.config.getAccessToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    }
    if (organizationId) headers['X-Organization-Id'] = organizationId;

    const response = await fetch(`${this.config.baseUrl}${path}${buildQueryString(query)}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (response.status === 401 && this.config.onUnauthorized) {
      await this.config.onUnauthorized();
    }

    if (!response.ok) {
      const errorBody = (await response.json().catch(() => null)) as ApiErrorBody | null;
      throw new ApiClientError(
        response.status,
        errorBody?.message ?? `Request failed with status ${response.status}`,
        errorBody?.details,
      );
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  }

  get<T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>): Promise<T> {
    return this.request<T>(path, { ...options, method: 'GET' });
  }

  post<T>(
    path: string,
    body?: unknown,
    options?: Omit<RequestOptions, 'method' | 'body'>,
  ): Promise<T> {
    return this.request<T>(path, { ...options, method: 'POST', body });
  }

  patch<T>(
    path: string,
    body?: unknown,
    options?: Omit<RequestOptions, 'method' | 'body'>,
  ): Promise<T> {
    return this.request<T>(path, { ...options, method: 'PATCH', body });
  }

  delete<T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>): Promise<T> {
    return this.request<T>(path, { ...options, method: 'DELETE' });
  }
}
