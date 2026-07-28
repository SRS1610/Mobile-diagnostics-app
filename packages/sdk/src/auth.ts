import type {
  LoginRequest,
  LoginResponse,
  RefreshTokenResponse,
  RegisterRequest,
  RegisterResponse,
} from '@diagnostics/types';

import type { ApiClient } from './client';

export class AuthApi {
  constructor(private readonly client: ApiClient) {}

  login(payload: LoginRequest): Promise<LoginResponse> {
    return this.client.post<LoginResponse>('/auth/login', payload, { auth: false });
  }

  register(payload: RegisterRequest): Promise<RegisterResponse> {
    return this.client.post<RegisterResponse>('/auth/register', payload, { auth: false });
  }

  refresh(refreshToken: string): Promise<RefreshTokenResponse> {
    return this.client.post<RefreshTokenResponse>(
      '/auth/refresh',
      { refreshToken },
      { auth: false },
    );
  }

  selectOrganization(organizationId: string): Promise<LoginResponse> {
    return this.client.post<LoginResponse>('/auth/select-organization', { organizationId });
  }
}
