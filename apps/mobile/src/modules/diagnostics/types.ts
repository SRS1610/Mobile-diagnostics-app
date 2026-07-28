/**
 * Contracts for the mobile diagnostic engine. The central architectural
 * rule: every hardware/button/sensor/connectivity check is one of exactly
 * three kinds, and the type system enforces that distinction rather than
 * leaving it as a runtime convention:
 *
 * - AUTOMATED — the OS/hardware API gives a definitive pass/fail signal.
 * - MANUAL    — there is no programmatic signal; the technician's
 *               confirmation IS the result (e.g. "did the vibration motor buzz?").
 * - HYBRID    — an automated signal is captured first, but the technician
 *               must still confirm it (e.g. touch-coverage looked complete,
 *               but did the screen actually feel responsive?).
 *
 * A fourth kind, UNSUPPORTED, exists for checks the current platform/SDK
 * genuinely cannot perform (e.g. NFC/USB probing in Expo managed
 * workflow) — it carries a `reason` instead of any run/confirm behavior,
 * so the UI can render "not available on this device" instead of a
 * silently-skipped test.
 */

export type TestOutcomeStatus = 'PASSED' | 'FAILED' | 'SKIPPED' | 'UNSUPPORTED';

export interface TestRunResult {
  status: TestOutcomeStatus;
  measuredValue?: number;
  metadata?: Record<string, unknown>;
}

interface BaseTestAdapter {
  /** Matches the corresponding HardwareTestKey/ButtonKey/SensorKey/ConnectivityKey string value. */
  key: string;
  label: string;
}

export interface AutomatedTestAdapter<TInput = void> extends BaseTestAdapter {
  kind: 'AUTOMATED';
  isSupported(): Promise<boolean>;
  run(input: TInput): Promise<TestRunResult>;
}

export interface ManualTestAdapter extends BaseTestAdapter {
  kind: 'MANUAL';
  instructions: string;
  isSupported(): Promise<boolean>;
  confirm(passed: boolean, notes?: string): TestRunResult;
}

export interface HybridTestAdapter<TInput = void> extends BaseTestAdapter {
  kind: 'HYBRID';
  instructions: string;
  isSupported(): Promise<boolean>;
  run(input: TInput): Promise<TestRunResult>;
  confirm(autoResult: TestRunResult, passed: boolean, notes?: string): TestRunResult;
}

export interface UnsupportedTestAdapter extends BaseTestAdapter {
  kind: 'UNSUPPORTED';
  reason: string;
}

/* eslint-disable @typescript-eslint/no-explicit-any -- a heterogeneous registry of adapters with
   different input shapes needs a type-erased union; each concrete adapter is still fully typed. */
export type TestAdapter =
  AutomatedTestAdapter<any> | ManualTestAdapter | HybridTestAdapter<any> | UnsupportedTestAdapter;
/* eslint-enable @typescript-eslint/no-explicit-any */

export type TestCategory = 'HARDWARE' | 'BUTTON' | 'SENSOR' | 'CONNECTIVITY';

export interface TestCategoryEntry {
  category: TestCategory;
  adapter: TestAdapter;
}
