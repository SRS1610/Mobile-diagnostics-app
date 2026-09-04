import { randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { SupabaseService } from '../supabase/supabase.service';

import type { CreateUploadUrlDto } from './dto/create-upload-url.dto';

const SIGNED_URL_TTL_SECONDS = 15 * 60;

export interface UploadUrlResult {
  uploadUrl: string;
  storageKey: string;
  expiresInSeconds: number;
}

/**
 * Thin abstraction over Supabase Storage. Every consumer goes through this
 * service rather than touching the Supabase client directly, so swapping
 * providers or adding e.g. virus scanning stays a one-file change.
 *
 * The bucket (see SUPABASE_STORAGE_BUCKET) is created public — cosmetic
 * capture images need a stable, unauthenticated URL for the CV service and
 * admin/mobile clients to fetch directly, the same assumption the prior
 * MinIO setup made. Presigned upload URLs still gate who can *write*.
 */
@Injectable()
export class StorageService {
  private readonly bucketName: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly supabase: SupabaseService,
  ) {
    this.bucketName = this.configService.get<string>('storage.bucketName')!;
  }

  async createUploadUrl(dto: CreateUploadUrlDto): Promise<UploadUrlResult> {
    const sanitizedFileName = dto.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageKey = `${dto.category}/${randomUUID()}-${sanitizedFileName}`;

    const { data, error } = await this.supabase.admin.storage
      .from(this.bucketName)
      .createSignedUploadUrl(storageKey);

    if (error || !data) {
      throw new InternalServerErrorException(
        `Failed to create a signed upload URL: ${error?.message ?? 'unknown error'}`,
      );
    }

    return {
      uploadUrl: data.signedUrl,
      storageKey,
      expiresInSeconds: SIGNED_URL_TTL_SECONDS,
    };
  }

  async createDownloadUrl(storageKey: string): Promise<string> {
    const { data, error } = await this.supabase.admin.storage
      .from(this.bucketName)
      .createSignedUrl(storageKey, SIGNED_URL_TTL_SECONDS);

    if (error || !data) {
      throw new InternalServerErrorException(
        `Failed to create a signed download URL: ${error?.message ?? 'unknown error'}`,
      );
    }

    return data.signedUrl;
  }

  /** Stable public URL for a stored object (bucket is created public — see class doc). */
  getPublicUrl(storageKey: string): string {
    const {
      data: { publicUrl },
    } = this.supabase.admin.storage.from(this.bucketName).getPublicUrl(storageKey);
    return publicUrl;
  }
}
