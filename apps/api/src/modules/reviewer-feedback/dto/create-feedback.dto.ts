import { DefectSeverity, DefectType, GradingLevel } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  MinLength,
  ValidateNested,
} from 'class-validator';

export enum DefectCorrectionAction {
  CONFIRM = 'CONFIRM',
  DISMISS = 'DISMISS',
  ADD_MISSED = 'ADD_MISSED',
  RECLASSIFY = 'RECLASSIFY',
}

export class DefectCorrectionDto {
  @IsOptional()
  @IsString()
  detectedDefectId?: string;

  @IsIn(Object.values(DefectCorrectionAction))
  action!: DefectCorrectionAction;

  @IsOptional()
  @IsEnum(DefectType)
  defectType?: DefectType;

  @IsOptional()
  @IsEnum(DefectSeverity)
  severity?: DefectSeverity;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(4)
  @ArrayMaxSize(4)
  boundingBox?: [number, number, number, number];
}

/** A reviewer's structured critique of one AI prediction — the training signal for retraining jobs. */
export class CreateFeedbackDto {
  @IsString()
  @MinLength(1)
  inspectionId!: string;

  @IsString()
  @MinLength(1)
  aiPredictionId!: string;

  @IsBoolean()
  agreedWithPrediction!: boolean;

  @IsOptional()
  @IsEnum(GradingLevel)
  correctedGrade?: GradingLevel;

  @IsOptional()
  @IsArray()
  @Type(() => DefectCorrectionDto)
  @ValidateNested({ each: true })
  defectCorrections?: DefectCorrectionDto[];

  @IsOptional()
  @IsString()
  notes?: string;
}
