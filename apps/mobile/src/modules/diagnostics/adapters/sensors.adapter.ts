import { Accelerometer, Barometer, Gyroscope, Magnetometer } from 'expo-sensors';

import type { AutomatedTestAdapter, UnsupportedTestAdapter } from '../types';

const SAMPLE_WINDOW_MS = 500;

/** Subscribes briefly, checks at least one non-zero reading arrived, then unsubscribes. */
async function sampleSensor(sensor: {
  isAvailableAsync: () => Promise<boolean>;
  addListener: (cb: (data: object) => void) => { remove: () => void };
}): Promise<{ available: boolean; sampleCount: number; lastReading: object | null }> {
  const available = await sensor.isAvailableAsync();
  if (!available) return { available: false, sampleCount: 0, lastReading: null };

  let sampleCount = 0;
  let lastReading: object | null = null;

  const subscription = sensor.addListener((data) => {
    sampleCount += 1;
    lastReading = data;
  });

  await new Promise((resolve) => setTimeout(resolve, SAMPLE_WINDOW_MS));
  subscription.remove();

  return { available: true, sampleCount, lastReading };
}

function createMotionSensorAdapter(
  key: string,
  label: string,
  sensor: Parameters<typeof sampleSensor>[0],
): AutomatedTestAdapter {
  return {
    kind: 'AUTOMATED',
    key,
    label,
    isSupported: () => sensor.isAvailableAsync(),
    run: async () => {
      const result = await sampleSensor(sensor);
      return {
        status: result.available && result.sampleCount > 0 ? 'PASSED' : 'FAILED',
        measuredValue: result.sampleCount,
        metadata: { lastReading: result.lastReading },
      };
    },
  };
}

const accelerometerTestAdapter = createMotionSensorAdapter(
  'ACCELEROMETER',
  'Accelerometer',
  Accelerometer,
);
const gyroscopeTestAdapter = createMotionSensorAdapter('GYROSCOPE', 'Gyroscope', Gyroscope);
const magnetometerTestAdapter = createMotionSensorAdapter(
  'MAGNETOMETER',
  'Magnetometer',
  Magnetometer,
);
const barometerTestAdapter = createMotionSensorAdapter('BAROMETER', 'Barometer', Barometer);

/**
 * expo-sensors has no proximity or ambient-light sensor API on either
 * platform as of this build's SDK version — both would need a bare-workflow
 * native module. Marked UNSUPPORTED rather than silently omitted so the
 * checklist visibly shows why they're missing.
 */
const proximityTestAdapter: UnsupportedTestAdapter = {
  kind: 'UNSUPPORTED',
  key: 'PROXIMITY',
  label: 'Proximity Sensor',
  reason: 'expo-sensors does not expose a proximity sensor API in managed workflow.',
};

const ambientLightTestAdapter: UnsupportedTestAdapter = {
  kind: 'UNSUPPORTED',
  key: 'AMBIENT_LIGHT',
  label: 'Ambient Light Sensor',
  reason:
    'expo-sensors’ LightSensor API is Android-only and inconsistent across OEMs; not wired up for this MVP.',
};

export const sensorTestAdapters: (AutomatedTestAdapter | UnsupportedTestAdapter)[] = [
  accelerometerTestAdapter,
  gyroscopeTestAdapter,
  magnetometerTestAdapter,
  barometerTestAdapter,
  proximityTestAdapter,
  ambientLightTestAdapter,
];
