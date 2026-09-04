import type {
  LoginRequest,
  LoginResponse,
  Organization,
  OrganizationSettings,
  RefreshTokenResponse,
  RegisterRequest,
  RegisterResponse,
  SelectOrganizationResponse,
} from '@diagnostics/types';

import type { ApiClient } from './client';

export interface OrganizationWithSettings extends Organization {
  settings: OrganizationSettings | null;
}

export interface UpdateOrganizationSettingsInput {
  lowConfidenceReviewThreshold?: number;
  requireReviewBeforeFinalization?: boolean;
  defaultGradingRulesetVersion?: string;
}

export class OrganizationsApi {
  constructor(private readonly client: ApiClient) {}

  getCurrent(organizationId: string): Promise<OrganizationWithSettings> {
    return this.client.get('/organizations/current', { organizationId });
  }

  getSettings(organizationId: string): Promise<OrganizationSettings> {
    return this.client.get('/organizations/current/settings', { organizationId });
  }

  updateSettings(
    organizationId: string,
    input: UpdateOrganizationSettingsInput,
  ): Promise<OrganizationSettings> {
    return this.client.patch('/organizations/current/settings', input, { organizationId });
  }
}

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

  selectOrganization(organizationId: string): Promise<SelectOrganizationResponse> {
    return this.client.post<SelectOrganizationResponse>('/auth/select-organization', {
      organizationId,
    });
  }
}
