import * as Application from 'expo-application';
import * as Battery from 'expo-battery';
import * as Device from 'expo-device';

import type { AutomatedTestAdapter } from '../types';

export interface DeviceInfoSnapshot {
  manufacturer: string | null;
  modelName: string | null;
  osName: string | null;
  osVersion: string | null;
  totalMemoryBytes: number | null;
  applicationId: string | null;
  batteryLevel: number | null;
}

/**
 * Not itself a submitted test result — this is read once at device-intake
 * time (screens/device-info.screen.tsx) to prefill/cross-check the device
 * record, and feeds context into the battery-health hardware test below.
 */
export async function getDeviceInfoSnapshot(): Promise<DeviceInfoSnapshot> {
  const batteryLevel = await Battery.getBatteryLevelAsync().catch(() => null);

  return {
    manufacturer: Device.manufacturer,
    modelName: Device.modelName,
    osName: Device.osName,
    osVersion: Device.osVersion,
    totalMemoryBytes: Device.totalMemory,
    applicationId: Application.applicationId,
    batteryLevel: batteryLevel === null ? null : Math.round(batteryLevel * 100),
  };
}

/**
 * Battery health has no direct "wear level" API on either platform in Expo
 * managed workflow — this reports current charge percentage as a proxy
 * automated signal, since a battery that won't hold charge / reports wildly
 * inconsistent levels across reads is itself a useful cosmetic-adjacent
 * diagnostic signal for refurb grading, even without true cycle-count data.
 */
export const batteryHealthTestAdapter: AutomatedTestAdapter = {
  kind: 'AUTOMATED',
  key: 'BATTERY_HEALTH',
  label: 'Battery',
  isSupported: async () => true,
  run: async () => {
    const level = await Battery.getBatteryLevelAsync();
    const state = await Battery.getBatteryStateAsync();
    const percent = Math.round(level * 100);

    return {
      status: percent > 0 ? 'PASSED' : 'FAILED',
      measuredValue: percent,
      metadata: { batteryState: state },
    };
  },
};
