import { SessionStatus } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class UpdateSessionStatusDto {
  @IsEnum(SessionStatus)
  status!: SessionStatus;
}
