import type {
  ButtonTestResult,
  ConnectivityTestResult,
  DeviceModel,
  DeviceWithModel,
  DiagnosticSession,
  HardwareTestResult,
  PaginatedResponse,
  PaginationQuery,
  SensorTestResult,
} from '@diagnostics/types';

import type { ApiClient } from './client';

/** apps/api's session detail/list endpoints always include device + every test-result category. */
export interface DiagnosticSessionWithTests extends DiagnosticSession {
  device: DeviceWithModel;
  hardwareTests: HardwareTestResult[];
  buttonTests: ButtonTestResult[];
  sensorTests: SensorTestResult[];
  connectivityTests: ConnectivityTestResult[];
}

export interface CreateDeviceModelInput {
  manufacturer: string;
  modelName: string;
  modelNumber: string;
  releaseYear?: number;
  referenceImageUrls?: string[];
}

export interface CreateDeviceInput {
  deviceModelId: string;
  serialNumber?: string;
  imei?: string;
  color?: string;
  storageCapacityGb?: number;
  intakeNotes?: string;
}

export interface CreateSessionInput {
  deviceId: string;
}

export type SessionStatusValue =
  'DRAFT' | 'HARDWARE_TESTING' | 'COSMETIC_CAPTURE' | 'PENDING_REVIEW' | 'COMPLETED' | 'CANCELLED';

export class DeviceModelsApi {
  constructor(private readonly client: ApiClient) {}

  list(organizationId: string, query?: PaginationQuery): Promise<PaginatedResponse<DeviceModel>> {
    return this.client.get('/device-models', { organizationId, query: { ...query } });
  }

  getById(organizationId: string, id: string): Promise<DeviceModel> {
    return this.client.get(`/device-models/${id}`, { organizationId });
  }

  create(organizationId: string, input: CreateDeviceModelInput): Promise<DeviceModel> {
    return this.client.post('/device-models', input, { organizationId });
  }
}

export class DevicesApi {
  constructor(private readonly client: ApiClient) {}

  list(
    organizationId: string,
    query?: PaginationQuery,
  ): Promise<PaginatedResponse<DeviceWithModel>> {
    return this.client.get('/devices', { organizationId, query: { ...query } });
  }

  getById(organizationId: string, id: string): Promise<DeviceWithModel> {
    return this.client.get(`/devices/${id}`, { organizationId });
  }

  create(organizationId: string, input: CreateDeviceInput): Promise<DeviceWithModel> {
    return this.client.post('/devices', input, { organizationId });
  }
}

export class DiagnosticSessionsApi {
  constructor(private readonly client: ApiClient) {}

  list(
    organizationId: string,
    query?: PaginationQuery & { status?: SessionStatusValue; deviceId?: string },
  ): Promise<PaginatedResponse<DiagnosticSessionWithTests>> {
    return this.client.get('/diagnostic-sessions', { organizationId, query: { ...query } });
  }

  getById(organizationId: string, id: string): Promise<DiagnosticSessionWithTests> {
    return this.client.get(`/diagnostic-sessions/${id}`, { organizationId });
  }

  create(organizationId: string, input: CreateSessionInput): Promise<DiagnosticSessionWithTests> {
    return this.client.post('/diagnostic-sessions', input, { organizationId });
  }

  updateStatus(
    organizationId: string,
    id: string,
    status: SessionStatusValue,
  ): Promise<DiagnosticSessionWithTests> {
    return this.client.patch(`/diagnostic-sessions/${id}/status`, { status }, { organizationId });
  }
}
