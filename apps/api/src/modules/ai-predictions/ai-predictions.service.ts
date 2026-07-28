import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InspectionStatus } from '@prisma/client';

import { PrismaService } from '../../database/prisma.service';
import { CosmeticInspectionsService } from '../cosmetic-inspections/cosmetic-inspections.service';
import { evaluateGrading } from '../grading/grading.rules';
import { GradingService } from '../grading/grading.service';
import { OrganizationsService } from '../organizations/organizations.service';

import {
  CV_INFERENCE_CLIENT,
  type CosmeticInspectionInferenceInput,
  type CosmeticInspectionInferenceResult,
  type CvInferenceClient,
} from './interfaces/ai-prediction.interface';

/** Default HTTP-backed implementation — calls the FastAPI CV service (apps/cv-service). */
@Injectable()
export class HttpCvInferenceClient implements CvInferenceClient {
  private readonly logger = new Logger(HttpCvInferenceClient.name);

  constructor(private readonly configService: ConfigService) {}

  async runCosmeticInspection(
    input: CosmeticInspectionInferenceInput,
  ): Promise<CosmeticInspectionInferenceResult> {
    const baseUrl = this.configService.get<string>('cvService.url');
    const apiKey = this.configService.get<string>('cvService.apiKey');

    const response = await fetch(`${baseUrl}/v1/inspections/run`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Key': apiKey ?? '',
      },
      body: JSON.stringify(input),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      this.logger.error(`CV service returned ${response.status}: ${body}`);
      throw new Error(`CV inference request failed with status ${response.status}`);
    }

    return (await response.json()) as CosmeticInspectionInferenceResult;
  }
}

@Injectable()
export class AIPredictionsService {
  private readonly logger = new Logger(AIPredictionsService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(CV_INFERENCE_CLIENT) private readonly cvClient: CvInferenceClient,
    private readonly cosmeticInspectionsService: CosmeticInspectionsService,
    private readonly gradingService: GradingService,
    private readonly organizationsService: OrganizationsService,
  ) {}

  /**
   * Runs inference for a PENDING inspection: calls the CV service, persists
   * DetectedDefect + AIPrediction rows, computes the initial GradingResult
   * via the deterministic rules engine, and advances the inspection to
   * COMPLETED/NEEDS_REVIEW (or FAILED on error).
   *
   * MVP note: invoked synchronously right after
   * CosmeticInspectionsService.trigger(). A BullMQ consumer on the
   * `cosmetic-inspection` queue (see common/constants/app.constants.ts) is
   * the natural production upgrade for retries/backpressure without
   * changing this method's contract.
   */
  async runInference(organizationId: string, inspectionId: string) {
    const inspection = await this.cosmeticInspectionsService.findOneOrThrow(
      organizationId,
      inspectionId,
    );

    await this.cosmeticInspectionsService.updateStatus(
      organizationId,
      inspectionId,
      InspectionStatus.PROCESSING,
    );

    const modelVersion = await this.prisma.modelVersion.findUniqueOrThrow({
      where: { id: inspection.modelVersionId },
    });

    try {
      const result = await this.cvClient.runCosmeticInspection({
        inspectionId,
        modelVersion: `${modelVersion.name}@${modelVersion.version}`,
        images: inspection.captureSet.images.map((image) => ({
          imageId: image.id,
          url: image.url,
          pose: image.pose,
        })),
      });

      await this.prisma.detectedDefect.createMany({
        data: result.defects.map((defect) => ({
          organizationId,
          inspectionId,
          imageId: defect.imageId,
          defectType: defect.defectType,
          severity: defect.severity,
          confidence: defect.confidence,
          boundingBox: defect.boundingBox,
        })),
      });

      const settings = await this.organizationsService.getSettings(organizationId);
      const { suggestedGrade, requiresReview } = evaluateGrading(
        result.defects,
        result.overallConfidence,
        settings.lowConfidenceReviewThreshold,
      );

      const aiPrediction = await this.prisma.aIPrediction.create({
        data: {
          organizationId,
          inspectionId,
          modelVersionId: inspection.modelVersionId,
          suggestedGrade,
          confidence: result.overallConfidence,
          requiresReview,
        },
      });

      await this.gradingService.createInitialResult({
        organizationId,
        sessionId: (
          await this.prisma.imageCaptureSet.findUniqueOrThrow({
            where: { id: inspection.captureSetId },
            select: { sessionId: true },
          })
        ).sessionId,
        inspectionId,
        aiPredictionId: aiPrediction.id,
        aiSuggestedGrade: suggestedGrade,
        aiConfidence: result.overallConfidence,
        requiresReview,
      });

      return this.cosmeticInspectionsService.updateStatus(
        organizationId,
        inspectionId,
        requiresReview ? InspectionStatus.NEEDS_REVIEW : InspectionStatus.COMPLETED,
      );
    } catch (error) {
      this.logger.error(`Inference failed for inspection ${inspectionId}`, error as Error);
      return this.cosmeticInspectionsService.updateStatus(
        organizationId,
        inspectionId,
        InspectionStatus.FAILED,
        { failureReason: (error as Error).message },
      );
    }
  }
}
