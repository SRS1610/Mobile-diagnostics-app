export type ImagePoseValue =
  | 'FRONT'
  | 'BACK'
  | 'TOP_EDGE'
  | 'BOTTOM_EDGE'
  | 'LEFT_EDGE'
  | 'RIGHT_EDGE'
  | 'SCREEN_CLOSEUP'
  | 'CAMERA_MODULE_CLOSEUP'
  | 'PORTS_CLOSEUP';

export type OverlayShape =
  'FULL_DEVICE_FRONT' | 'FULL_DEVICE_BACK' | 'EDGE_STRIP' | 'CLOSEUP_CIRCLE';

export interface ImagePoseConfig {
  pose: ImagePoseValue;
  title: string;
  description: string;
  overlayShape: OverlayShape;
  /** Device orientation the guide overlay assumes, purely for the capture UI. */
  deviceOrientation: 'PORTRAIT' | 'LANDSCAPE';
}

/** Canonical taxonomy of every required capture angle — the source of truth capture-guide.ts sequences over. */
export const IMAGE_POSE_CONFIG: Record<ImagePoseValue, ImagePoseConfig> = {
  FRONT: {
    pose: 'FRONT',
    title: 'Front',
    description: 'Lay the device screen-up, centered in frame, in even lighting.',
    overlayShape: 'FULL_DEVICE_FRONT',
    deviceOrientation: 'PORTRAIT',
  },
  BACK: {
    pose: 'BACK',
    title: 'Back',
    description: 'Flip the device over — back panel centered in frame.',
    overlayShape: 'FULL_DEVICE_BACK',
    deviceOrientation: 'PORTRAIT',
  },
  TOP_EDGE: {
    pose: 'TOP_EDGE',
    title: 'Top Edge',
    description: 'Rotate to show the top edge (power button/SIM tray side) straight-on.',
    overlayShape: 'EDGE_STRIP',
    deviceOrientation: 'LANDSCAPE',
  },
  BOTTOM_EDGE: {
    pose: 'BOTTOM_EDGE',
    title: 'Bottom Edge',
    description: 'Rotate to show the bottom edge (charging port side) straight-on.',
    overlayShape: 'EDGE_STRIP',
    deviceOrientation: 'LANDSCAPE',
  },
  LEFT_EDGE: {
    pose: 'LEFT_EDGE',
    title: 'Left Edge',
    description: 'Show the left edge straight-on, full length in frame.',
    overlayShape: 'EDGE_STRIP',
    deviceOrientation: 'PORTRAIT',
  },
  RIGHT_EDGE: {
    pose: 'RIGHT_EDGE',
    title: 'Right Edge',
    description: 'Show the right edge straight-on, full length in frame.',
    overlayShape: 'EDGE_STRIP',
    deviceOrientation: 'PORTRAIT',
  },
  SCREEN_CLOSEUP: {
    pose: 'SCREEN_CLOSEUP',
    title: 'Screen Close-up',
    description: 'Move in close on the screen surface to capture scratches/cracks at high detail.',
    overlayShape: 'CLOSEUP_CIRCLE',
    deviceOrientation: 'PORTRAIT',
  },
  CAMERA_MODULE_CLOSEUP: {
    pose: 'CAMERA_MODULE_CLOSEUP',
    title: 'Camera Module Close-up',
    description: 'Move in close on the rear camera module/lenses.',
    overlayShape: 'CLOSEUP_CIRCLE',
    deviceOrientation: 'PORTRAIT',
  },
  PORTS_CLOSEUP: {
    pose: 'PORTS_CLOSEUP',
    title: 'Ports Close-up',
    description: 'Move in close on the charging port and any visible corrosion/lint/damage.',
    overlayShape: 'CLOSEUP_CIRCLE',
    deviceOrientation: 'PORTRAIT',
  },
};

export const ALL_IMAGE_POSES: ImagePoseValue[] = Object.keys(IMAGE_POSE_CONFIG) as ImagePoseValue[];
