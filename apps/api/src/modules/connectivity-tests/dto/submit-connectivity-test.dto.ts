import { ConnectivityKey, TestExecutionMode, TestStatus } from '@prisma/client';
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

export class SubmitConnectivityTestDto {
  @IsString()
  sessionId!: string;

  @IsEnum(ConnectivityKey)
  testKey!: ConnectivityKey;

  @IsEnum(TestExecutionMode)
  executionMode!: TestExecutionMode;

  @IsEnum(TestStatus)
  status!: TestStatus;

  /** e.g. measured signal strength (dBm) or negotiated link speed (Mbps). */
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
