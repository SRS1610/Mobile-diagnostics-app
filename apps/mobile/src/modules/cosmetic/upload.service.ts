import * as FileSystem from 'expo-file-system';

import { api } from '../../lib/api';

import type { ImagePoseValue } from './image-pose';

export interface CaptureUploadInput {
  organizationId: string;
  sessionId: string;
  pose: ImagePoseValue;
  /** Local file URI from expo-camera's takePictureAsync(), e.g. "file:///...jpg". */
  localUri: string;
  width: number;
  height: number;
}

/**
 * Orchestrates the full capture -> upload -> register flow: request a
 * presigned URL, PUT the local file straight to object storage (never
 * through the API server), then register the resulting image against the
 * session's capture set. Screens call this one method rather than
 * juggling three SDK calls themselves.
 */
export class CosmeticUploadService {
  async uploadCapturedImage(input: CaptureUploadInput) {
    const fileInfo = await FileSystem.getInfoAsync(input.localUri);
    if (!fileInfo.exists) {
      throw new Error(`Captured file not found at ${input.localUri}`);
    }

    const fileName = input.localUri.split('/').pop() ?? `${input.pose.toLowerCase()}.jpg`;
    const contentType = 'image/jpeg';

    const { uploadUrl, storageKey, captureSetId } = await api.imageCapture.requestUploadUrl(
      input.organizationId,
      { sessionId: input.sessionId, fileName, contentType },
    );

    const blob = await (await fetch(input.localUri)).blob();
    await api.imageCapture.uploadToPresignedUrl(uploadUrl, blob, contentType);

    return api.imageCapture.registerImage(input.organizationId, {
      captureSetId,
      pose: input.pose,
      storageKey,
      width: input.width,
      height: input.height,
      capturedAt: new Date().toISOString(),
    });
  }
}

export const cosmeticUploadService = new CosmeticUploadService();
