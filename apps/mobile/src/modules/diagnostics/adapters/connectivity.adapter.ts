import * as Location from 'expo-location';
import * as Network from 'expo-network';

import type { AutomatedTestAdapter, UnsupportedTestAdapter } from '../types';

const wifiTestAdapter: AutomatedTestAdapter = {
  kind: 'AUTOMATED',
  key: 'WIFI',
  label: 'Wi-Fi',
  isSupported: async () => true,
  run: async () => {
    const state = await Network.getNetworkStateAsync();
    const connected = state.isConnected && state.type === Network.NetworkStateType.WIFI;
    return { status: connected ? 'PASSED' : 'FAILED', metadata: { networkType: state.type } };
  },
};

const cellularTestAdapter: AutomatedTestAdapter = {
  kind: 'AUTOMATED',
  key: 'CELLULAR',
  label: 'Cellular Data',
  isSupported: async () => true,
  run: async () => {
    const state = await Network.getNetworkStateAsync();
    const connected = state.isConnected && state.type === Network.NetworkStateType.CELLULAR;
    return { status: connected ? 'PASSED' : 'FAILED', metadata: { networkType: state.type } };
  },
};

const gpsTestAdapter: AutomatedTestAdapter = {
  kind: 'AUTOMATED',
  key: 'GPS',
  label: 'GPS',
  isSupported: async () => {
    const { granted } = await Location.getForegroundPermissionsAsync();
    return granted || (await Location.requestForegroundPermissionsAsync()).granted;
  },
  run: async () => {
    const enabled = await Location.hasServicesEnabledAsync();
    if (!enabled) {
      return { status: 'FAILED', metadata: { reason: 'location services disabled' } };
    }
    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return {
      status: 'PASSED',
      measuredValue: position.coords.accuracy ?? undefined,
      metadata: { latitude: position.coords.latitude, longitude: position.coords.longitude },
    };
  },
};

/**
 * Expo's managed workflow has no JS-level API to probe raw Bluetooth/NFC/USB
 * hardware state (that requires a config plugin + native module, or bare
 * workflow) — rather than fake a result, these are explicitly UNSUPPORTED so
 * the UI can say so instead of silently reporting a false pass/fail.
 */
function createUnsupportedAdapter(
  key: string,
  label: string,
  reason: string,
): UnsupportedTestAdapter {
  return { kind: 'UNSUPPORTED', key, label, reason };
}

const bluetoothTestAdapter = createUnsupportedAdapter(
  'BLUETOOTH',
  'Bluetooth',
  'Requires a native Bluetooth module not included in the Expo managed workflow build.',
);

const nfcTestAdapter = createUnsupportedAdapter(
  'NFC',
  'NFC',
  'Requires a native NFC module not included in the Expo managed workflow build.',
);

const usbTestAdapter = createUnsupportedAdapter(
  'USB',
  'USB',
  'No JS-level API exposes USB port/data-line state in Expo managed workflow.',
);

export const connectivityTestAdapters: (AutomatedTestAdapter | UnsupportedTestAdapter)[] = [
  wifiTestAdapter,
  cellularTestAdapter,
  gpsTestAdapter,
  bluetoothTestAdapter,
  nfcTestAdapter,
  usbTestAdapter,
];
