/**
 * Mobile-local types. Domain entities (Device, DiagnosticSession, etc.) come
 * from @diagnostics/types — this file only holds types specific to the
 * mobile app's own navigation/UI concerns.
 */

/** Every screen in the guided technician workflow, and the params it needs. */
export type RootStackParamList = {
  SignIn: undefined;
  OrgSelect: undefined;
  DeviceIntake: undefined;
  DeviceInfo: { deviceId: string };
  DiagnosticsChecklist: { sessionId: string };
  TouchscreenTest: { sessionId: string };
  AudioTest: { sessionId: string };
  CameraTest: { sessionId: string };
  ConnectivityTest: { sessionId: string };
  ButtonTest: { sessionId: string };
  CosmeticCapture: { sessionId: string };
  CosmeticResults: { sessionId: string; inspectionId: string };
  ManualReview: { sessionId: string; inspectionId: string };
  FinalReport: { sessionId: string };
  SyncStatus: undefined;
};

export type RootStackRouteName = keyof RootStackParamList;
