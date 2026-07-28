import { ImagePose } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsInt, IsString, Min, MinLength } from 'class-validator';

/** Confirms an image already PUT to a presigned upload URL and links it to a capture set. */
export class RegisterImageDto {
  @IsString()
  @MinLength(1)
  captureSetId!: string;

  @IsEnum(ImagePose)
  pose!: ImagePose;

  @IsString()
  @MinLength(1)
  storageKey!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  width!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  height!: number;

  @IsDateString()
  capturedAt!: string;
}
