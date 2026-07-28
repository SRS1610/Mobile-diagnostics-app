import { IsString, MinLength } from 'class-validator';

export class CreateRetrainingJobDto {
  @IsString()
  @MinLength(1)
  baseModelVersionId!: string;
}
