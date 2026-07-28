import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { CameraType } from 'expo-camera';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  frontCameraTestAdapter,
  rearCameraTestAdapter,
} from '../modules/diagnostics/adapters/camera.adapter';
import { diagnosticEngine } from '../modules/diagnostics/diagnostic-engine';
import type { TestRunResult } from '../modules/diagnostics/types';
import { useSessionStore } from '../store/session.store';
import { colors, radii, spacing, typography } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'CameraTest'>;

const SUB_TESTS = [
  { adapter: rearCameraTestAdapter, facing: 'back' as CameraType },
  { adapter: frontCameraTestAdapter, facing: 'front' as CameraType },
];

export function CameraTestScreen({ route, navigation }: Props) {
  const { sessionId } = route.params;
  const organizationId = useSessionStore((state) => state.activeOrganizationId)!;
  const [permission, requestPermission] = useCameraPermissions();
  const [stepIndex, setStepIndex] = useState(0);
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [autoResult, setAutoResult] = useState<TestRunResult | null>(null);
  const cameraRef = useRef<CameraView | null>(null);
  const startedAtRef = useRef(new Date().toISOString());

  const current = SUB_TESTS[stepIndex];

  if (!permission) return null;
  if (!permission.granted) {
    return (
      <View style={styles.centered}>
        <Text style={styles.instructions}>Camera permission is required for this test.</Text>
        <Pressable style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Grant Permission</Text>
        </Pressable>
      </View>
    );
  }

  if (!current) return null;

  async function handleCapture() {
    if (!current) return;
    const photo = await cameraRef.current?.takePictureAsync({ quality: 0.7 });
    if (!photo) return;
    setCapturedUri(photo.uri);
    setAutoResult(await current.adapter.run({ capturedUri: photo.uri }));
  }

  async function handleConfirm(passed: boolean) {
    if (!autoResult || !current) return;
    const finalResult = current.adapter.confirm(autoResult, passed);
    await diagnosticEngine.submitResult({
      organizationId,
      sessionId,
      category: 'HARDWARE',
      testKey: current.adapter.key,
      executionMode: 'HYBRID',
      result: finalResult,
      startedAt: startedAtRef.current,
      operatorConfirmed: true,
    });

    if (stepIndex + 1 < SUB_TESTS.length) {
      setStepIndex(stepIndex + 1);
      setCapturedUri(null);
      setAutoResult(null);
      startedAtRef.current = new Date().toISOString();
    } else {
      navigation.goBack();
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{current.adapter.label}</Text>

      {!capturedUri ? (
        <>
          <CameraView ref={cameraRef} style={styles.camera} facing={current.facing} />
          <Pressable style={styles.button} onPress={handleCapture}>
            <Text style={styles.buttonText}>Capture Photo</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Image source={{ uri: capturedUri }} style={styles.camera} />
          <Text style={styles.instructions}>Does the photo look sharp with correct colors?</Text>
          <View style={styles.confirmRow}>
            <Pressable
              style={[styles.button, styles.passButton]}
              onPress={() => handleConfirm(true)}
            >
              <Text style={styles.buttonText}>Pass</Text>
            </Pressable>
            <Pressable
              style={[styles.button, styles.failButton]}
              onPress={() => handleConfirm(false)}
            >
              <Text style={styles.buttonText}>Fail</Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.lg,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: spacing.lg,
  },
  title: {
    ...typography.heading,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  camera: {
    flex: 1,
    borderRadius: radii.md,
    marginBottom: spacing.md,
  },
  instructions: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    padding: spacing.md,
    alignItems: 'center',
    flex: 1,
  },
  confirmRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  passButton: {
    backgroundColor: colors.success,
  },
  failButton: {
    backgroundColor: colors.danger,
  },
  buttonText: {
    ...typography.subheading,
    color: colors.background,
  },
});
