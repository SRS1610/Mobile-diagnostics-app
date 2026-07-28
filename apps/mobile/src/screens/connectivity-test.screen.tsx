import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { connectivityTestAdapters } from '../modules/diagnostics/adapters/connectivity.adapter';
import { diagnosticEngine } from '../modules/diagnostics/diagnostic-engine';
import type { TestOutcomeStatus } from '../modules/diagnostics/types';
import { useSessionStore } from '../store/session.store';
import { colors, radii, spacing, typography } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'ConnectivityTest'>;

function statusColor(status: TestOutcomeStatus | 'RUNNING' | 'PENDING') {
  switch (status) {
    case 'PASSED':
      return colors.success;
    case 'FAILED':
      return colors.danger;
    case 'UNSUPPORTED':
      return colors.textSecondary;
    default:
      return colors.warning;
  }
}

export function ConnectivityTestScreen({ route, navigation }: Props) {
  const { sessionId } = route.params;
  const organizationId = useSessionStore((state) => state.activeOrganizationId)!;
  const [results, setResults] = useState<Record<string, TestOutcomeStatus | 'RUNNING' | 'PENDING'>>(
    Object.fromEntries(connectivityTestAdapters.map((adapter) => [adapter.key, 'PENDING'])),
  );

  async function runOne(adapterKey: string) {
    const adapter = connectivityTestAdapters.find((item) => item.key === adapterKey);
    if (!adapter) return;

    const startedAt = new Date().toISOString();
    setResults((prev) => ({ ...prev, [adapterKey]: 'RUNNING' }));

    const result =
      adapter.kind === 'UNSUPPORTED'
        ? { status: 'UNSUPPORTED' as const, metadata: { reason: adapter.reason } }
        : await adapter.run();

    setResults((prev) => ({ ...prev, [adapterKey]: result.status }));

    await diagnosticEngine.submitResult({
      organizationId,
      sessionId,
      category: 'CONNECTIVITY',
      testKey: adapter.key,
      executionMode: 'AUTOMATED',
      result,
      startedAt,
    });
  }

  async function handleRunAll() {
    for (const adapter of connectivityTestAdapters) {
      // eslint-disable-next-line no-await-in-loop -- sequential by design, one radio at a time
      await runOne(adapter.key);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Connectivity Test</Text>
      <Text style={styles.subtitle}>Checks Wi-Fi, cellular, GPS, Bluetooth, NFC, and USB.</Text>

      {connectivityTestAdapters.map((adapter) => (
        <View key={adapter.key} style={styles.row}>
          <View style={styles.rowText}>
            <Text style={styles.rowLabel}>{adapter.label}</Text>
            {adapter.kind === 'UNSUPPORTED' ? (
              <Text style={styles.rowReason}>{adapter.reason}</Text>
            ) : null}
          </View>
          {results[adapter.key] === 'RUNNING' ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Text
              style={[
                styles.statusBadge,
                { color: statusColor(results[adapter.key] ?? 'PENDING') },
              ]}
            >
              {results[adapter.key] ?? 'PENDING'}
            </Text>
          )}
        </View>
      ))}

      <Pressable style={styles.button} onPress={handleRunAll}>
        <Text style={styles.buttonText}>Run All Checks</Text>
      </Pressable>
      <Pressable style={[styles.button, styles.doneButton]} onPress={() => navigation.goBack()}>
        <Text style={styles.buttonText}>Done</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    padding: spacing.lg,
  },
  title: {
    ...typography.heading,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  rowText: {
    flex: 1,
  },
  rowLabel: {
    ...typography.subheading,
    color: colors.textPrimary,
  },
  rowReason: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  statusBadge: {
    ...typography.caption,
    fontWeight: '700',
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  doneButton: {
    backgroundColor: colors.surfaceAlt,
  },
  buttonText: {
    ...typography.subheading,
    color: colors.background,
  },
});
