import { randomUUID } from 'node:crypto';

import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { CreateUploadUrlDto } from './dto/create-upload-url.dto';

const UPLOAD_URL_TTL_SECONDS = 15 * 60;

export interface UploadUrlResult {
  uploadUrl: string;
  storageKey: string;
  expiresInSeconds: number;
}

/**
 * Thin abstraction over S3-compatible object storage (MinIO in dev, any
 * S3-compatible provider in prod). Every consumer goes through this service
 * rather than touching the S3 SDK directly, so swapping providers or adding
 * e.g. virus scanning stays a one-file change.
 */
@Injectable()
export class StorageService {
  private readonly client: S3Client;
  private readonly bucketName: string;
  private readonly publicBaseUrl: string;

  constructor(private readonly configService: ConfigService) {
    const endpoint = this.configService.get<string>('storage.endpoint')!;
    this.bucketName = this.configService.get<string>('storage.bucketName')!;
    this.publicBaseUrl = `${endpoint}/${this.bucketName}`;

    this.client = new S3Client({
      endpoint,
      region: this.configService.get<string>('storage.region'),
      forcePathStyle: this.configService.get<boolean>('storage.forcePathStyle'),
      credentials: {
        accessKeyId: this.configService.get<string>('storage.accessKeyId')!,
        secretAccessKey: this.configService.get<string>('storage.secretAccessKey')!,
      },
    });
  }

  async createUploadUrl(dto: CreateUploadUrlDto): Promise<UploadUrlResult> {
    const sanitizedFileName = dto.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageKey = `${dto.category}/${randomUUID()}-${sanitizedFileName}`;

    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: storageKey,
      ContentType: dto.contentType,
    });

    const uploadUrl = await getSignedUrl(this.client, command, {
      expiresIn: UPLOAD_URL_TTL_SECONDS,
    });

    return { uploadUrl, storageKey, expiresInSeconds: UPLOAD_URL_TTL_SECONDS };
  }

  async createDownloadUrl(storageKey: string): Promise<string> {
    const command = new GetObjectCommand({ Bucket: this.bucketName, Key: storageKey });
    return getSignedUrl(this.client, command, { expiresIn: UPLOAD_URL_TTL_SECONDS });
  }

  /** Stable public URL for a stored object (bucket is expected to allow read access). */
  getPublicUrl(storageKey: string): string {
    return `${this.publicBaseUrl}/${storageKey}`;
  }
}
