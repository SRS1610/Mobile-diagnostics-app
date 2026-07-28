import { Camera } from 'expo-camera';

import type { HybridTestAdapter } from '../types';

export interface CameraRunInput {
  /** Local file URI of the photo captured by screens/camera-test.screen.tsx. */
  capturedUri: string | null;
}

function createCameraTestAdapter(
  key: 'FRONT_CAMERA' | 'REAR_CAMERA',
  label: string,
): HybridTestAdapter<CameraRunInput> {
  return {
    kind: 'HYBRID',
    key,
    label,
    instructions: `Open the ${label.toLowerCase()} and capture a test photo, then confirm it looks sharp with correct colors.`,
    isSupported: async () => {
      const { status } = await Camera.getCameraPermissionsAsync();
      return status !== 'denied';
    },
    // The automated signal is just "did a photo file get produced" — actual
    // image quality (focus, dead pixels, color accuracy) requires human
    // judgement, which is what confirm() captures.
    run: async (input) => ({
      status: input.capturedUri ? 'PASSED' : 'FAILED',
      metadata: { capturedUri: input.capturedUri },
    }),
    confirm: (autoResult, passed, notes) => ({
      status: passed ? 'PASSED' : 'FAILED',
      metadata: { ...autoResult.metadata, notes, autoStatus: autoResult.status },
    }),
  };
}

export const frontCameraTestAdapter = createCameraTestAdapter('FRONT_CAMERA', 'Front Camera');
export const rearCameraTestAdapter = createCameraTestAdapter('REAR_CAMERA', 'Rear Camera');
