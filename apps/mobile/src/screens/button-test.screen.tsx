import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { buttonTestAdapters } from '../modules/diagnostics/adapters/button-test.adapter';
import { diagnosticEngine } from '../modules/diagnostics/diagnostic-engine';
import { useSessionStore } from '../store/session.store';
import { colors, radii, spacing, typography } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'ButtonTest'>;

export function ButtonTestScreen({ route, navigation }: Props) {
  const { sessionId } = route.params;
  const organizationId = useSessionStore((state) => state.activeOrganizationId)!;
  const [stepIndex, setStepIndex] = useState(0);
  const startedAtRef = useRef(new Date().toISOString());

  const current = buttonTestAdapters[stepIndex];

  async function handleConfirm(passed: boolean) {
    if (!current) return;
    const result = current.confirm(passed);
    await diagnosticEngine.submitResult({
      organizationId,
      sessionId,
      category: 'BUTTON',
      testKey: current.key,
      executionMode: 'MANUAL',
      result,
      startedAt: startedAtRef.current,
      operatorConfirmed: true,
    });

    if (stepIndex + 1 < buttonTestAdapters.length) {
      setStepIndex(stepIndex + 1);
      startedAtRef.current = new Date().toISOString();
    } else {
      navigation.goBack();
    }
  }

  if (!current) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.step}>
        Button {stepIndex + 1} of {buttonTestAdapters.length}
      </Text>
      <Text style={styles.title}>{current.label}</Text>
      <Text style={styles.instructions}>{current.instructions}</Text>

      <View style={styles.confirmRow}>
        <Pressable style={[styles.button, styles.passButton]} onPress={() => handleConfirm(true)}>
          <Text style={styles.buttonText}>Works</Text>
        </Pressable>
        <Pressable style={[styles.button, styles.failButton]} onPress={() => handleConfirm(false)}>
          <Text style={styles.buttonText}>Fails</Text>
        </Pressable>
      </View>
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
  step: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  title: {
    ...typography.heading,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  instructions: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  confirmRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  button: {
    borderRadius: radii.md,
    padding: spacing.md,
    alignItems: 'center',
    flex: 1,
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
