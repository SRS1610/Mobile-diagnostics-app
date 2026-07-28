import { AuthApi, OrganizationsApi } from './auth';
import { ApiClient, type ApiClientConfig } from './client';
import {
  CosmeticInspectionsApi,
  ImageCaptureApi,
  ModelVersionsApi,
  RetrainingApi,
  ReviewerFeedbackApi,
} from './cosmetic';
import { DeviceModelsApi, DevicesApi, DiagnosticSessionsApi } from './diagnostic-sessions';
import { DashboardApi, ReportsApi } from './reports';
import { ButtonTestsApi, ConnectivityTestsApi, HardwareTestsApi, SensorTestsApi } from './tests';

export * from './auth';
export * from './client';
export * from './cosmetic';
export * from './diagnostic-sessions';
export * from './reports';
export * from './tests';

/**
 * Single entry point for consuming the whole API surface — apps/mobile and
 * apps/admin construct one `DiagnosticsSdk` at startup and pass it through
 * their respective app-level providers/contexts.
 */
export class DiagnosticsSdk {
  readonly auth: AuthApi;
  readonly organizations: OrganizationsApi;
  readonly deviceModels: DeviceModelsApi;
  readonly devices: DevicesApi;
  readonly diagnosticSessions: DiagnosticSessionsApi;
  readonly hardwareTests: HardwareTestsApi;
  readonly buttonTests: ButtonTestsApi;
  readonly sensorTests: SensorTestsApi;
  readonly connectivityTests: ConnectivityTestsApi;
  readonly imageCapture: ImageCaptureApi;
  readonly cosmeticInspections: CosmeticInspectionsApi;
  readonly reviewerFeedback: ReviewerFeedbackApi;
  readonly modelVersions: ModelVersionsApi;
  readonly retrainingJobs: RetrainingApi;
  readonly reports: ReportsApi;
  readonly dashboard: DashboardApi;

  constructor(config: ApiClientConfig) {
    const client = new ApiClient(config);

    this.auth = new AuthApi(client);
    this.organizations = new OrganizationsApi(client);
    this.deviceModels = new DeviceModelsApi(client);
    this.devices = new DevicesApi(client);
    this.diagnosticSessions = new DiagnosticSessionsApi(client);
    this.hardwareTests = new HardwareTestsApi(client);
    this.buttonTests = new ButtonTestsApi(client);
    this.sensorTests = new SensorTestsApi(client);
    this.connectivityTests = new ConnectivityTestsApi(client);
    this.imageCapture = new ImageCaptureApi(client);
    this.cosmeticInspections = new CosmeticInspectionsApi(client);
    this.reviewerFeedback = new ReviewerFeedbackApi(client);
    this.modelVersions = new ModelVersionsApi(client);
    this.retrainingJobs = new RetrainingApi(client);
    this.reports = new ReportsApi(client);
    this.dashboard = new DashboardApi(client);
  }
}
