import { HardwareTestKey, TestExecutionMode, TestStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
} from 'class-validator';

export class SubmitHardwareTestDto {
  @IsString()
  sessionId!: string;

  @IsEnum(HardwareTestKey)
  testKey!: HardwareTestKey;

  @IsEnum(TestExecutionMode)
  executionMode!: TestExecutionMode;

  @IsEnum(TestStatus)
  status!: TestStatus;

  /** e.g. measured battery-health percentage. Not every hardware test has one. */
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  measuredValue?: number;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;

  /** Required when executionMode is MANUAL or HYBRID. */
  @IsOptional()
  @IsBoolean()
  operatorConfirmed?: boolean;

  @IsDateString()
  startedAt!: string;

  @IsOptional()
  @IsDateString()
  completedAt?: string;
}
