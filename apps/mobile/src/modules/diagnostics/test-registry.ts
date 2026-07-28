import { microphoneTestAdapter, speakerTestAdapter } from './adapters/audio.adapter';
import { buttonTestAdapters } from './adapters/button-test.adapter';
import { frontCameraTestAdapter, rearCameraTestAdapter } from './adapters/camera.adapter';
import { connectivityTestAdapters } from './adapters/connectivity.adapter';
import { batteryHealthTestAdapter } from './adapters/device-info.adapter';
import { sensorTestAdapters } from './adapters/sensors.adapter';
import { touchscreenAdapter } from './adapters/touchscreen.adapter';
import type { TestAdapter, TestCategory, TestCategoryEntry } from './types';

const HARDWARE_ADAPTERS: TestAdapter[] = [
  touchscreenAdapter,
  speakerTestAdapter,
  microphoneTestAdapter,
  frontCameraTestAdapter,
  rearCameraTestAdapter,
  batteryHealthTestAdapter,
  // FINGERPRINT_SENSOR / FACE_UNLOCK / CHARGING_PORT / SCREEN_DISPLAY are
  // intentionally not registered yet — see README Phase 2 notes. The
  // registry is additive, so wiring them up later is a one-line addition
  // here, not a refactor.
];

const CATEGORY_ADAPTERS: Record<TestCategory, TestAdapter[]> = {
  HARDWARE: HARDWARE_ADAPTERS,
  BUTTON: buttonTestAdapters,
  SENSOR: sensorTestAdapters,
  CONNECTIVITY: connectivityTestAdapters,
};

/** Flat, queryable index of every adapter the app knows about, by key and by category. */
class TestRegistry {
  private readonly byKey = new Map<string, TestCategoryEntry>();

  constructor(categoryAdapters: Record<TestCategory, TestAdapter[]>) {
    for (const [category, adapters] of Object.entries(categoryAdapters) as [
      TestCategory,
      TestAdapter[],
    ][]) {
      for (const adapter of adapters) {
        this.byKey.set(adapter.key, { category, adapter });
      }
    }
  }

  get(key: string): TestCategoryEntry | undefined {
    return this.byKey.get(key);
  }

  listByCategory(category: TestCategory): TestAdapter[] {
    return CATEGORY_ADAPTERS[category];
  }

  all(): TestCategoryEntry[] {
    return [...this.byKey.values()];
  }
}

export const testRegistry = new TestRegistry(CATEGORY_ADAPTERS);
