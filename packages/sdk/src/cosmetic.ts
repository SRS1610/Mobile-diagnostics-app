import type {
  AIPrediction,
  CosmeticImage,
  CosmeticInspection,
  DetectedDefect,
  DeviceWithModel,
  GradingResult,
  ImageCaptureSet,
  ModelVersion,
  PaginatedResponse,
  PaginationQuery,
  RetrainingJob,
} from '@diagnostics/types';

import type { ApiClient } from './client';

/** apps/api always returns the capture set together with its images. */
export interface ImageCaptureSetWithImages extends ImageCaptureSet {
  images: CosmeticImage[];
}

/** apps/api's cosmetic-inspections endpoints always include these nested relations. */
export interface CosmeticInspectionWithDetails extends CosmeticInspection {
  detectedDefects: DetectedDefect[];
  aiPrediction: AIPrediction | null;
  gradingResult: GradingResult | null;
  captureSet: ImageCaptureSetWithImages;
}

/** Lighter shape returned by the list endpoint (review queue) — no detectedDefects array, but device context for display. */
export interface CosmeticInspectionListItem extends CosmeticInspection {
  aiPrediction: AIPrediction | null;
  gradingResult: GradingResult | null;
  captureSet: ImageCaptureSet & {
    session: { id: string; device: DeviceWithModel };
  };
}

export type InspectionStatusValue =
  | 'PENDING'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'FAILED'
  | 'NEEDS_REVIEW';

export interface RequestUploadUrlInput {
  sessionId: string;
  fileName: string;
  contentType: string;
}

export interface RequestUploadUrlResult {
  captureSetId: string;
  uploadUrl: string;
  storageKey: string;
  expiresInSeconds: number;
}

export interface RegisterImageInput {
  captureSetId: string;
  pose: string;
  storageKey: string;
  width: number;
  height: number;
  capturedAt: string;
}

export class ImageCaptureApi {
  constructor(private readonly client: ApiClient) {}

  getForSession(organizationId: string, sessionId: string): Promise<ImageCaptureSetWithImages> {
    return this.client.get(`/image-capture/session/${sessionId}`, { organizationId });
  }

  requestUploadUrl(
    organizationId: string,
    input: RequestUploadUrlInput,
  ): Promise<RequestUploadUrlResult> {
    return this.client.post('/image-capture/upload-url', input, { organizationId });
  }

  /** PUTs the raw file bytes straight to object storage using the presigned URL — bypasses the API. */
  async uploadToPresignedUrl(uploadUrl: string, file: Blob, contentType: string): Promise<void> {
    const response = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': contentType },
      body: file,
    });
    if (!response.ok) {
      throw new Error(`Upload to storage failed with status ${response.status}`);
    }
  }

  registerImage(organizationId: string, input: RegisterImageInput) {
    return this.client.post('/image-capture/register', input, { organizationId });
  }
}

export type ReviewDecisionValue = 'APPROVE' | 'OVERRIDE';

export interface ReviewInspectionInput {
  decision: ReviewDecisionValue;
  finalGrade?: string;
  overrideReason?: string;
  dismissedDefectIds?: string[];
}

export class CosmeticInspectionsApi {
  constructor(private readonly client: ApiClient) {}

  /** Defaults to NEEDS_REVIEW server-side — this is the admin review queue. */
  list(
    organizationId: string,
    query?: PaginationQuery & { status?: InspectionStatusValue },
  ): Promise<PaginatedResponse<CosmeticInspectionListItem>> {
    return this.client.get('/cosmetic-inspections', { organizationId, query: { ...query } });
  }

  getById(organizationId: string, id: string): Promise<CosmeticInspectionWithDetails> {
    return this.client.get(`/cosmetic-inspections/${id}`, { organizationId });
  }

  trigger(organizationId: string, captureSetId: string): Promise<CosmeticInspectionWithDetails> {
    return this.client.post('/cosmetic-inspections/trigger', { captureSetId }, { organizationId });
  }

  review(
    organizationId: string,
    id: string,
    input: ReviewInspectionInput,
  ): Promise<CosmeticInspectionWithDetails> {
    return this.client.patch(`/cosmetic-inspections/${id}/review`, input, { organizationId });
  }
}

export interface CreateFeedbackInput {
  inspectionId: string;
  aiPredictionId: string;
  agreedWithPrediction: boolean;
  correctedGrade?: string;
  defectCorrections?: Array<{
    detectedDefectId?: string;
    action: 'CONFIRM' | 'DISMISS' | 'ADD_MISSED' | 'RECLASSIFY';
    defectType?: string;
    severity?: string;
    boundingBox?: [number, number, number, number];
  }>;
  notes?: string;
}

export class ReviewerFeedbackApi {
  constructor(private readonly client: ApiClient) {}

  create(organizationId: string, input: CreateFeedbackInput) {
    return this.client.post('/reviewer-feedback', input, { organizationId });
  }

  listForInspection(organizationId: string, inspectionId: string) {
    return this.client.get(`/reviewer-feedback/inspection/${inspectionId}`, { organizationId });
  }
}

export type ModelStageValue = 'TRAINING' | 'STAGING' | 'CANARY' | 'PRODUCTION' | 'DEPRECATED' | 'ARCHIVED';

export interface CreateModelVersionInput {
  name: string;
  version: string;
  artifactUri: string;
  metrics?: Record<string, number>;
}

/** ModelVersion is a platform-global resource — no organizationId is scoped into these calls server-side, but the auth context still requires an authenticated + tenant-resolved caller (see TenantGuard). */
export class ModelVersionsApi {
  constructor(private readonly client: ApiClient) {}

  list(organizationId: string, query?: PaginationQuery): Promise<PaginatedResponse<ModelVersion>> {
    return this.client.get('/model-versions', { organizationId, query: { ...query } });
  }

  getById(organizationId: string, id: string): Promise<ModelVersion> {
    return this.client.get(`/model-versions/${id}`, { organizationId });
  }

  create(organizationId: string, input: CreateModelVersionInput): Promise<ModelVersion> {
    return this.client.post('/model-versions', input, { organizationId });
  }

  promote(organizationId: string, id: string, stage: ModelStageValue): Promise<ModelVersion> {
    return this.client.patch(`/model-versions/${id}/promote`, { stage }, { organizationId });
  }
}

export interface CreateRetrainingJobInput {
  baseModelVersionId: string;
}

export class RetrainingApi {
  constructor(private readonly client: ApiClient) {}

  list(organizationId: string, query?: PaginationQuery): Promise<PaginatedResponse<RetrainingJob>> {
    return this.client.get('/retraining-jobs', { organizationId, query: { ...query } });
  }

  getById(organizationId: string, id: string): Promise<RetrainingJob> {
    return this.client.get(`/retraining-jobs/${id}`, { organizationId });
  }

  create(organizationId: string, input: CreateRetrainingJobInput): Promise<RetrainingJob> {
    return this.client.post('/retraining-jobs', input, { organizationId });
  }
}
