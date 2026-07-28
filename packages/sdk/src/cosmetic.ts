import type {
  AIPrediction,
  CosmeticImage,
  CosmeticInspection,
  DetectedDefect,
  GradingResult,
  ImageCaptureSet,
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
