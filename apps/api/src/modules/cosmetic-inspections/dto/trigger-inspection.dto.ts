import { IsString, MinLength } from 'class-validator';

export class TriggerInspectionDto {
  @IsString()
  @MinLength(1)
  captureSetId!: string;
}
