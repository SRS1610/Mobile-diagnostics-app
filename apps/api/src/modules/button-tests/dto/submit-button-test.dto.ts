import { ButtonKey, TestExecutionMode, TestStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class SubmitButtonTestDto {
  @IsString()
  sessionId!: string;

  @IsEnum(ButtonKey)
  testKey!: ButtonKey;

  @IsEnum(TestExecutionMode)
  executionMode!: TestExecutionMode;

  @IsEnum(TestStatus)
  status!: TestStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  pressCount?: number;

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
