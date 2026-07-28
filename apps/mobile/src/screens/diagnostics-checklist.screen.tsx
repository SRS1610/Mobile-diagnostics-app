import { SessionStatus } from '@diagnostics/types';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { api } from '../lib/api';
import { batteryHealthTestAdapter } from '../modules/diagnostics/adapters/device-info.adapter';
import { sensorTestAdapters } from '../modules/diagnostics/adapters/sensors.adapter';
import { diagnosticEngine } from '../modules/diagnostics/diagnostic-engine';
import { useSessionStore } from '../store/session.store';
import { colors, radii, spacing, typography } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'DiagnosticsChecklist'>;

interface ChecklistEntry {
  title: string;
  description: string;
  route: 'TouchscreenTest' | 'AudioTest' | 'CameraTest' | 'ConnectivityTest' | 'ButtonTest';
}

const CHECKLIST_ENTRIES: ChecklistEntry[] = [
  {
    title: 'Touchscreen',
    description: 'Digitizer coverage and responsiveness',
    route: 'TouchscreenTest',
  },
  { title: 'Audio', description: 'Speaker and microphone', route: 'AudioTest' },
  { title: 'Cameras', description: 'Front and rear camera capture', route: 'CameraTest' },
  {
    title: 'Connectivity',
    description: 'Wi-Fi, cellular, GPS, Bluetooth, NFC, USB',
    route: 'ConnectivityTest',
  },
  { title: 'Buttons', description: 'Power, volume, home, mute, shutter', route: 'ButtonTest' },
];

export function DiagnosticsChecklistScreen({ route, navigation }: Props) {
  const { sessionId } = route.params;
  const organizationId = useSessionStore((state) => state.activeOrganizationId)!;
  const hasRunBackgroundChecks = useRef(false);

  const sessionQuery = useQuery({
    queryKey: ['session', organizationId, sessionId],
    queryFn: () => api.diagnosticSessions.getById(organizationId, sessionId),
  });

  useEffect(() => {
    if (sessionQuery.data?.status === SessionStatus.DRAFT) {
      api.diagnosticSessions.updateStatus(
        organizationId,
        sessionId,
        SessionStatus.HARDWARE_TESTING,
      );
    }
  }, [organizationId, sessionId, sessionQuery.data?.status]);

  // Sensors + battery have no dedicated screen (pure AUTOMATED, nothing for
  // a technician to confirm) — run them silently once when the checklist
  // first loads.
  useEffect(() => {
    if (hasRunBackgroundChecks.current) return;
    hasRunBackgroundChecks.current = true;

    (async () => {
      const startedAt = new Date().toISOString();
      const result = await batteryHealthTestAdapter.run();
      await diagnosticEngine.submitResult({
        organizationId,
        sessionId,
        category: 'HARDWARE',
        testKey: batteryHealthTestAdapter.key,
        executionMode: 'AUTOMATED',
        result,
        startedAt,
      });

      for (const adapter of sensorTestAdapters) {
        const sensorStartedAt = new Date().toISOString();
        const sensorResult =
          adapter.kind === 'UNSUPPORTED'
            ? { status: 'UNSUPPORTED' as const, metadata: { reason: adapter.reason } }
            : await adapter.run(undefined);

        await diagnosticEngine.submitResult({
          organizationId,
          sessionId,
          category: 'SENSOR',
          testKey: adapter.key,
          executionMode: 'AUTOMATED',
          result: sensorResult,
          startedAt: sensorStartedAt,
        });
      }
    })();
  }, [organizationId, sessionId]);

  async function handleProceedToCosmetic() {
    await api.diagnosticSessions.updateStatus(
      organizationId,
      sessionId,
      SessionStatus.COSMETIC_CAPTURE,
    );
    navigation.navigate('CosmeticCapture', { sessionId });
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Diagnostics Checklist</Text>
      <Text style={styles.subtitle}>Session status: {sessionQuery.data?.status ?? 'loading…'}</Text>

      {CHECKLIST_ENTRIES.map((entry) => (
        <Pressable
          key={entry.route}
          style={styles.card}
          onPress={() => navigation.navigate(entry.route, { sessionId })}
        >
          <Text style={styles.cardTitle}>{entry.title}</Text>
          <Text style={styles.cardDescription}>{entry.description}</Text>
        </Pressable>
      ))}

      <Pressable style={styles.proceedButton} onPress={handleProceedToCosmetic}>
        <Text style={styles.proceedButtonText}>Proceed to Cosmetic Capture</Text>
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
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  cardTitle: {
    ...typography.subheading,
    color: colors.textPrimary,
  },
  cardDescription: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  proceedButton: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  proceedButtonText: {
    ...typography.subheading,
    color: colors.background,
  },
});
