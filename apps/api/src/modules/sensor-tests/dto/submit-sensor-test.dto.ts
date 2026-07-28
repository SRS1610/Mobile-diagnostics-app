import { SensorKey, TestExecutionMode, TestStatus } from '@prisma/client';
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

export class SubmitSensorTestDto {
  @IsString()
  sessionId!: string;

  @IsEnum(SensorKey)
  testKey!: SensorKey;

  @IsEnum(TestExecutionMode)
  executionMode!: TestExecutionMode;

  @IsEnum(TestStatus)
  status!: TestStatus;

  /** e.g. raw accelerometer/gyroscope reading magnitude used to auto-pass/fail. */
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
