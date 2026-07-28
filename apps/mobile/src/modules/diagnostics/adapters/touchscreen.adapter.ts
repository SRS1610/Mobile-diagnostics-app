import type { HybridTestAdapter } from '../types';

const COVERAGE_PASS_THRESHOLD = 0.9;

export interface TouchscreenRunInput {
  /** Fraction (0-1) of the on-screen touch-grid zones the technician has touched. See screens/touchscreen-test.screen.tsx. */
  touchedZoneRatio: number;
  deadZoneCount: number;
}

/**
 * HYBRID: the touchscreen-test screen renders a grid the technician drags
 * a finger across; `run()` turns that automated coverage measurement into a
 * preliminary signal, but the technician still confirms the screen actually
 * *felt* responsive (a digitizer can report full coverage while still
 * lagging or double-registering touches).
 */
export const touchscreenAdapter: HybridTestAdapter<TouchscreenRunInput> = {
  kind: 'HYBRID',
  key: 'TOUCHSCREEN_DIGITIZER',
  label: 'Touchscreen',
  instructions:
    'Drag your finger across every zone of the grid until all zones are highlighted, then confirm.',
  isSupported: async () => true,
  run: async (input) => ({
    status:
      input.deadZoneCount === 0 && input.touchedZoneRatio >= COVERAGE_PASS_THRESHOLD
        ? 'PASSED'
        : 'FAILED',
    measuredValue: input.touchedZoneRatio,
    metadata: { deadZoneCount: input.deadZoneCount },
  }),
  confirm: (autoResult, passed, notes) => ({
    status: passed ? 'PASSED' : 'FAILED',
    measuredValue: autoResult.measuredValue,
    metadata: { ...autoResult.metadata, notes, autoStatus: autoResult.status },
  }),
};
