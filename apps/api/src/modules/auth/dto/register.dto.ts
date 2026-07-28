import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsString()
  @MinLength(1)
  fullName!: string;

  /**
   * Membership id of a pending invite (see MembershipsService.invite). MVP
   * simplification: the invite "token" is the invited Membership's own id,
   * which is an unguessable cuid — a dedicated single-use token table is a
   * natural Phase 2 hardening step but isn't needed for the MVP flow.
   */
  @IsOptional()
  @IsString()
  inviteToken?: string;

  /** Required when not joining via inviteToken — creates a brand-new organization. */
  @IsOptional()
  @IsString()
  organizationName?: string;
}
