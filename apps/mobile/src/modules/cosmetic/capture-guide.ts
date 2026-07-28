import { ALL_IMAGE_POSES, IMAGE_POSE_CONFIG, type ImagePoseValue } from './image-pose';

export interface CaptureGuideStep {
  pose: ImagePoseValue;
  stepNumber: number;
  totalSteps: number;
  title: string;
  description: string;
}

/** The fixed, ordered walkthrough screens/cosmetic-capture.screen.tsx renders one step at a time. */
export const CAPTURE_GUIDE_STEPS: CaptureGuideStep[] = ALL_IMAGE_POSES.map((pose, index) => ({
  pose,
  stepNumber: index + 1,
  totalSteps: ALL_IMAGE_POSES.length,
  title: IMAGE_POSE_CONFIG[pose].title,
  description: IMAGE_POSE_CONFIG[pose].description,
}));

/** Returns the next pose the technician still needs to capture, or null once the set is complete. */
export function getNextRequiredPose(capturedPoses: ImagePoseValue[]): ImagePoseValue | null {
  return ALL_IMAGE_POSES.find((pose) => !capturedPoses.includes(pose)) ?? null;
}

export function getCaptureProgress(capturedPoses: ImagePoseValue[]): {
  completed: number;
  total: number;
} {
  return { completed: capturedPoses.length, total: ALL_IMAGE_POSES.length };
}

export function isCaptureComplete(capturedPoses: ImagePoseValue[]): boolean {
  return ALL_IMAGE_POSES.every((pose) => capturedPoses.includes(pose));
}
