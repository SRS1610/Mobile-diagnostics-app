import type { ManualTestAdapter } from '../types';

/**
 * Physical buttons have no reliable cross-platform programmatic read in
 * Expo managed workflow (volume/power key events aren't exposed to JS), so
 * every button check is MANUAL: the technician presses the button and
 * confirms what happened.
 */
function createButtonTestAdapter(
  key: string,
  label: string,
  instructions: string,
): ManualTestAdapter {
  return {
    kind: 'MANUAL',
    key,
    label,
    instructions,
    isSupported: async () => true,
    confirm: (passed, notes) => ({
      status: passed ? 'PASSED' : 'FAILED',
      metadata: notes ? { notes } : undefined,
    }),
  };
}

export const buttonTestAdapters: ManualTestAdapter[] = [
  createButtonTestAdapter(
    'POWER',
    'Power Button',
    'Press the power button once — screen should sleep/wake.',
  ),
  createButtonTestAdapter(
    'VOLUME_UP',
    'Volume Up',
    'Press volume up repeatedly — the on-screen volume indicator should increase.',
  ),
  createButtonTestAdapter(
    'VOLUME_DOWN',
    'Volume Down',
    'Press volume down repeatedly — the on-screen volume indicator should decrease.',
  ),
  createButtonTestAdapter(
    'HOME',
    'Home Button/Gesture',
    'Trigger the home button or gesture — device should return to the home screen.',
  ),
  createButtonTestAdapter(
    'MUTE_SWITCH',
    'Mute Switch',
    'Toggle the physical mute switch — ringer should mute/unmute audibly.',
  ),
  createButtonTestAdapter(
    'CAMERA_SHUTTER',
    'Camera Shutter Button',
    'If present, press the dedicated camera shutter button while the camera app is open.',
  ),
];
