import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { api } from '../lib/api';
import {
  localDiagnosticsStorage,
  type PendingTestSubmission,
} from '../modules/diagnostics/adapters/storage.adapter';
import { colors, radii, spacing, typography } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'SyncStatus'>;

async function resubmit(item: PendingTestSubmission): Promise<void> {
  const { organizationId, ...payload } = item.payload as Record<string, unknown> & {
    organizationId: string;
  };

  switch (item.category) {
    case 'HARDWARE':
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- queued payload was already validated at original submit time
      await api.hardwareTests.submit(organizationId, payload as any);
      break;
    case 'BUTTON':
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await api.buttonTests.submit(organizationId, payload as any);
      break;
    case 'SENSOR':
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await api.sensorTests.submit(organizationId, payload as any);
      break;
    case 'CONNECTIVITY':
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await api.connectivityTests.submit(organizationId, payload as any);
      break;
  }
}

export function SyncStatusScreen(_props: Props) {
  const [pending, setPending] = useState<PendingTestSubmission[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);

  const refresh = useCallback(() => {
    localDiagnosticsStorage.loadPending().then(setPending);
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  async function handleSyncAll() {
    setIsSyncing(true);
    try {
      for (const item of pending) {
        try {
          // eslint-disable-next-line no-await-in-loop -- intentionally sequential, one queued item at a time
          await resubmit(item);
          // eslint-disable-next-line no-await-in-loop
          await localDiagnosticsStorage.remove(item.id);
        } catch {
          // Leave it queued — will retry next sync pass.
        }
      }
      refresh();
    } finally {
      setIsSyncing(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Sync Status</Text>
      <Text style={styles.subtitle}>
        {pending.length === 0
          ? 'All results synced.'
          : `${pending.length} result(s) queued offline`}
      </Text>

      <FlatList
        data={pending}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.rowLabel}>
              {item.category} · session {item.sessionId.slice(0, 8)}
            </Text>
            <Text style={styles.rowMeta}>
              Queued {new Date(item.queuedAt).toLocaleTimeString()}
            </Text>
          </View>
        )}
      />

      {pending.length > 0 ? (
        <Pressable style={styles.button} onPress={handleSyncAll} disabled={isSyncing}>
          {isSyncing ? (
            <ActivityIndicator color={colors.background} />
          ) : (
            <Text style={styles.buttonText}>Sync Now</Text>
          )}
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  rowLabel: {
    ...typography.body,
    color: colors.textPrimary,
  },
  rowMeta: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  buttonText: {
    ...typography.subheading,
    color: colors.background,
  },
});
