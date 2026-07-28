import type { DefectSeverity, DefectType } from '@prisma/client';

/** One image handed to the CV service for a single inspection run. */
export interface InferenceImageInput {
  imageId: string;
  url: string;
  pose: string;
}

export interface CosmeticInspectionInferenceInput {
  inspectionId: string;
  modelVersion: string;
  images: InferenceImageInput[];
}

export interface DefectDetectionResult {
  imageId: string;
  defectType: DefectType;
  severity: DefectSeverity;
  /** Per-detection confidence, 0-1. */
  confidence: number;
  /** Normalized [x, y, width, height] in 0-1 image-relative coordinates. */
  boundingBox: [number, number, number, number];
}

export interface CosmeticInspectionInferenceResult {
  /** Overall confidence in the aggregate grading suggestion, 0-1. */
  overallConfidence: number;
  defects: DefectDetectionResult[];
}

/**
 * Boundary between the deterministic Nest backend and the CV inference
 * service (apps/cv-service). AIPredictionsService depends on this interface,
 * not on any specific transport — the default implementation calls
 * cv-service over HTTP, but a test double or a future queue-based
 * implementation can be swapped in via the CV_INFERENCE_CLIENT provider
 * token without touching orchestration logic.
 */
export interface CvInferenceClient {
  runCosmeticInspection(
    input: CosmeticInspectionInferenceInput,
  ): Promise<CosmeticInspectionInferenceResult>;
}

export const CV_INFERENCE_CLIENT = Symbol('CV_INFERENCE_CLIENT');
