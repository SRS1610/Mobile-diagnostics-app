import { api } from '../../lib/api';

import { localDiagnosticsStorage } from './adapters/storage.adapter';
import { DiagnosticEngine } from './diagnostic-engine';
import { testRegistry } from './test-registry';

// Isolate DiagnosticEngine from the real SDK, offline-queue storage, and
// adapter registry (which pulls in expo-camera/expo-av/expo-sensors/etc. —
// out of scope for this unit test; adapter-level behavior belongs in each
// adapter's own spec).
jest.mock('../../lib/api', () => ({
  api: {
    hardwareTests: { submit: jest.fn() },
    buttonTests: { submit: jest.fn() },
    sensorTests: { submit: jest.fn() },
    connectivityTests: { submit: jest.fn() },
  },
}));

jest.mock('./adapters/storage.adapter', () => ({
  localDiagnosticsStorage: { enqueue: jest.fn() },
}));

jest.mock('./test-registry', () => ({
  testRegistry: { get: jest.fn() },
}));

const mockedApi = api as unknown as {
  hardwareTests: { submit: jest.Mock };
  buttonTests: { submit: jest.Mock };
  sensorTests: { submit: jest.Mock };
  connectivityTests: { submit: jest.Mock };
};
const mockedStorage = localDiagnosticsStorage as unknown as { enqueue: jest.Mock };
const mockedRegistry = testRegistry as unknown as { get: jest.Mock };

describe('DiagnosticEngine', () => {
  let engine: DiagnosticEngine;

  beforeEach(() => {
    jest.clearAllMocks();
    engine = new DiagnosticEngine();
  });

  describe('submitResult', () => {
    it('submits a HARDWARE result via hardwareTests.submit and reports synced: true', async () => {
      mockedApi.hardwareTests.submit.mockResolvedValue({ id: 'result_1' });

      const outcome = await engine.submitResult({
        organizationId: 'org_1',
        sessionId: 'session_1',
        category: 'HARDWARE',
        testKey: 'TOUCHSCREEN_DIGITIZER',
        executionMode: 'HYBRID',
        result: { status: 'PASSED', measuredValue: 0.97 },
        startedAt: '2026-01-01T00:00:00.000Z',
        operatorConfirmed: true,
      });

      expect(outcome).toEqual({ synced: true });
      expect(mockedApi.hardwareTests.submit).toHaveBeenCalledWith(
        'org_1',
        expect.objectContaining({
          sessionId: 'session_1',
          testKey: 'TOUCHSCREEN_DIGITIZER',
          executionMode: 'HYBRID',
          status: 'PASSED',
          measuredValue: 0.97,
          operatorConfirmed: true,
        }),
      );
      expect(mockedStorage.enqueue).not.toHaveBeenCalled();
    });

    it('maps result.measuredValue to pressCount for BUTTON submissions', async () => {
      mockedApi.buttonTests.submit.mockResolvedValue({ id: 'result_2' });

      await engine.submitResult({
        organizationId: 'org_1',
        sessionId: 'session_1',
        category: 'BUTTON',
        testKey: 'VOLUME_UP',
        executionMode: 'MANUAL',
        result: { status: 'PASSED', measuredValue: 3 },
        startedAt: '2026-01-01T00:00:00.000Z',
      });

      expect(mockedApi.buttonTests.submit).toHaveBeenCalledWith(
        'org_1',
        expect.objectContaining({ pressCount: 3 }),
      );
    });

    it('queues the result locally and reports synced: false when the API call fails', async () => {
      mockedApi.connectivityTests.submit.mockRejectedValue(new Error('network unreachable'));

      const outcome = await engine.submitResult({
        organizationId: 'org_1',
        sessionId: 'session_1',
        category: 'CONNECTIVITY',
        testKey: 'WIFI',
        executionMode: 'AUTOMATED',
        result: { status: 'FAILED' },
        startedAt: '2026-01-01T00:00:00.000Z',
      });

      expect(outcome).toEqual({ synced: false });
      expect(mockedStorage.enqueue).toHaveBeenCalledWith(
        expect.objectContaining({
          category: 'CONNECTIVITY',
          sessionId: 'session_1',
        }),
      );
    });

    it('preserves an UNSUPPORTED result status rather than coercing it', async () => {
      mockedApi.sensorTests.submit.mockResolvedValue({ id: 'result_3' });

      await engine.submitResult({
        organizationId: 'org_1',
        sessionId: 'session_1',
        category: 'SENSOR',
        testKey: 'PROXIMITY',
        executionMode: 'AUTOMATED',
        result: { status: 'UNSUPPORTED', metadata: { reason: 'not available on this device' } },
        startedAt: '2026-01-01T00:00:00.000Z',
      });

      expect(mockedApi.sensorTests.submit).toHaveBeenCalledWith(
        'org_1',
        expect.objectContaining({ status: 'UNSUPPORTED' }),
      );
    });
  });

  describe('categoryFor', () => {
    it('delegates to the test registry', () => {
      mockedRegistry.get.mockReturnValue({ category: 'HARDWARE', adapter: {} });

      expect(engine.categoryFor('TOUCHSCREEN_DIGITIZER')).toBe('HARDWARE');
      expect(mockedRegistry.get).toHaveBeenCalledWith('TOUCHSCREEN_DIGITIZER');
    });

    it('returns undefined for an unknown test key', () => {
      mockedRegistry.get.mockReturnValue(undefined);

      expect(engine.categoryFor('unknown-key')).toBeUndefined();
    });
  });
});
