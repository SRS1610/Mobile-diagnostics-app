import type {
  ButtonTestResult,
  ConnectivityTestResult,
  HardwareTestResult,
  SensorTestResult,
} from '@diagnostics/types';

import type { ApiClient } from './client';

export type TestExecutionModeValue = 'AUTOMATED' | 'MANUAL' | 'HYBRID';
export type TestStatusValue =
  'PENDING' | 'RUNNING' | 'PASSED' | 'FAILED' | 'SKIPPED' | 'UNSUPPORTED';

interface BaseSubmitTestInput {
  sessionId: string;
  executionMode: TestExecutionModeValue;
  status: TestStatusValue;
  metadata?: Record<string, unknown>;
  operatorConfirmed?: boolean;
  startedAt: string;
  completedAt?: string;
}

export interface SubmitHardwareTestInput extends BaseSubmitTestInput {
  testKey: string;
  measuredValue?: number;
}

export interface SubmitButtonTestInput extends BaseSubmitTestInput {
  testKey: string;
  pressCount?: number;
}

export interface SubmitSensorTestInput extends BaseSubmitTestInput {
  testKey: string;
  measuredValue?: number;
}

export interface SubmitConnectivityTestInput extends BaseSubmitTestInput {
  testKey: string;
  measuredValue?: number;
}

export class HardwareTestsApi {
  constructor(private readonly client: ApiClient) {}

  listForSession(organizationId: string, sessionId: string): Promise<HardwareTestResult[]> {
    return this.client.get('/hardware-tests', { organizationId, query: { sessionId } });
  }

  submit(organizationId: string, input: SubmitHardwareTestInput): Promise<HardwareTestResult> {
    return this.client.post('/hardware-tests', input, { organizationId });
  }
}

export class ButtonTestsApi {
  constructor(private readonly client: ApiClient) {}

  listForSession(organizationId: string, sessionId: string): Promise<ButtonTestResult[]> {
    return this.client.get('/button-tests', { organizationId, query: { sessionId } });
  }

  submit(organizationId: string, input: SubmitButtonTestInput): Promise<ButtonTestResult> {
    return this.client.post('/button-tests', input, { organizationId });
  }
}

export class SensorTestsApi {
  constructor(private readonly client: ApiClient) {}

  listForSession(organizationId: string, sessionId: string): Promise<SensorTestResult[]> {
    return this.client.get('/sensor-tests', { organizationId, query: { sessionId } });
  }

  submit(organizationId: string, input: SubmitSensorTestInput): Promise<SensorTestResult> {
    return this.client.post('/sensor-tests', input, { organizationId });
  }
}

export class ConnectivityTestsApi {
  constructor(private readonly client: ApiClient) {}

  listForSession(organizationId: string, sessionId: string): Promise<ConnectivityTestResult[]> {
    return this.client.get('/connectivity-tests', { organizationId, query: { sessionId } });
  }

  submit(
    organizationId: string,
    input: SubmitConnectivityTestInput,
  ): Promise<ConnectivityTestResult> {
    return this.client.post('/connectivity-tests', input, { organizationId });
  }
}
