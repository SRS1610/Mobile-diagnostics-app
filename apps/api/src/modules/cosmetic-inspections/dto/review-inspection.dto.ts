import { GradingLevel } from '@prisma/client';
import {
  IsArray,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  MinLength,
  ValidateIf,
} from 'class-validator';

export enum ReviewDecision {
  APPROVE = 'APPROVE',
  OVERRIDE = 'OVERRIDE',
}

/**
 * Reviewer decision on a completed inspection: either confirm the AI's
 * suggested grade as-is, or override it with a human-decided final grade.
 * Individual detections can also be dismissed as false positives here.
 */
export class ReviewInspectionDto {
  @IsIn(Object.values(ReviewDecision))
  decision!: ReviewDecision;

  @ValidateIf((dto: ReviewInspectionDto) => dto.decision === ReviewDecision.OVERRIDE)
  @IsEnum(GradingLevel)
  finalGrade?: GradingLevel;

  @ValidateIf((dto: ReviewInspectionDto) => dto.decision === ReviewDecision.OVERRIDE)
  @IsString()
  @MinLength(1)
  overrideReason?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  dismissedDefectIds?: string[];
}
