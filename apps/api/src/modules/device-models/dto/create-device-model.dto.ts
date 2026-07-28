import { Type } from 'class-transformer';
import { IsArray, IsInt, IsOptional, IsString, IsUrl, Max, Min, MinLength } from 'class-validator';

const CURRENT_YEAR = new Date().getFullYear();

export class CreateDeviceModelDto {
  @IsString()
  @MinLength(1)
  manufacturer!: string;

  @IsString()
  @MinLength(1)
  modelName!: string;

  @IsString()
  @MinLength(1)
  modelNumber!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1990)
  @Max(CURRENT_YEAR + 1)
  releaseYear?: number;

  @IsOptional()
  @IsArray()
  @IsUrl({}, { each: true })
  referenceImageUrls?: string[];
}
