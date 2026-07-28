import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  microphoneTestAdapter,
  speakerTestAdapter,
} from '../modules/diagnostics/adapters/audio.adapter';
import { diagnosticEngine } from '../modules/diagnostics/diagnostic-engine';
import type { TestRunResult } from '../modules/diagnostics/types';
import { useSessionStore } from '../store/session.store';
import { colors, radii, spacing, typography } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'AudioTest'>;

const SUB_TESTS = [speakerTestAdapter, microphoneTestAdapter];

export function AudioTestScreen({ route, navigation }: Props) {
  const { sessionId } = route.params;
  const organizationId = useSessionStore((state) => state.activeOrganizationId)!;
  const [stepIndex, setStepIndex] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [autoResult, setAutoResult] = useState<TestRunResult | null>(null);
  const startedAtRef = useRef(new Date().toISOString());

  const currentAdapter = SUB_TESTS[stepIndex];

  async function handleRun() {
    if (!currentAdapter) return;
    setIsRunning(true);
    try {
      setAutoResult(await currentAdapter.run());
    } finally {
      setIsRunning(false);
    }
  }

  async function handleConfirm(passed: boolean) {
    if (!currentAdapter || !autoResult) return;
    const finalResult = currentAdapter.confirm(autoResult, passed);
    await diagnosticEngine.submitResult({
      organizationId,
      sessionId,
      category: 'HARDWARE',
      testKey: currentAdapter.key,
      executionMode: 'HYBRID',
      result: finalResult,
      startedAt: startedAtRef.current,
      operatorConfirmed: true,
    });

    if (stepIndex + 1 < SUB_TESTS.length) {
      setStepIndex(stepIndex + 1);
      setAutoResult(null);
      startedAtRef.current = new Date().toISOString();
    } else {
      navigation.goBack();
    }
  }

  if (!currentAdapter) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{currentAdapter.label}</Text>
      <Text style={styles.step}>
        Step {stepIndex + 1} of {SUB_TESTS.length}
      </Text>
      <Text style={styles.instructions}>{currentAdapter.instructions}</Text>

      {!autoResult ? (
        <Pressable style={styles.button} onPress={handleRun} disabled={isRunning}>
          {isRunning ? (
            <ActivityIndicator color={colors.background} />
          ) : (
            <Text style={styles.buttonText}>Run Test</Text>
          )}
        </Pressable>
      ) : (
        <View style={styles.confirmRow}>
          <Pressable style={[styles.button, styles.passButton]} onPress={() => handleConfirm(true)}>
            <Text style={styles.buttonText}>Pass</Text>
          </Pressable>
          <Pressable
            style={[styles.button, styles.failButton]}
            onPress={() => handleConfirm(false)}
          >
            <Text style={styles.buttonText}>Fail</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.lg,
    justifyContent: 'center',
  },
  title: {
    ...typography.heading,
    color: colors.textPrimary,
  },
  step: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  instructions: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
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
