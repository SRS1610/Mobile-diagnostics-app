import { IsString, Matches, MinLength } from 'class-validator';

/**
 * Generic presigned-upload-URL request, reused by any module that needs to
 * put a file into object storage (cosmetic images today; device intake
 * photos or report PDFs could reuse it later).
 */
export class CreateUploadUrlDto {
  @IsString()
  @MinLength(1)
  fileName!: string;

  @IsString()
  @Matches(/^(image|application)\/[a-zA-Z0-9.+-]+$/, {
    message: 'contentType must be a valid image/* or application/* MIME type',
  })
  contentType!: string;

  /** Namespacing prefix for the storage key, e.g. "cosmetic-images/org123/session456". */
  @IsString()
  @MinLength(1)
  category!: string;
}
