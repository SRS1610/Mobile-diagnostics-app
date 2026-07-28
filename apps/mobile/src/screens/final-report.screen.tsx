import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api } from '../lib/api';
import { useSessionStore } from '../store/session.store';
import { colors, radii, spacing, typography } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'FinalReport'>;

export function FinalReportScreen({ route, navigation }: Props) {
  const { sessionId } = route.params;
  const organizationId = useSessionStore((state) => state.activeOrganizationId)!;
  const queryClient = useQueryClient();

  const reportQuery = useQuery({
    queryKey: ['report', organizationId, sessionId],
    queryFn: () => api.reports.generate(organizationId, sessionId),
  });

  const finalizeMutation = useMutation({
    mutationFn: () => api.reports.finalize(organizationId, sessionId),
    onSuccess: (report) => {
      queryClient.setQueryData(['report', organizationId, sessionId], report);
    },
  });

  if (reportQuery.isLoading || !reportQuery.data) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const report = reportQuery.data;
  const summary = report.summary;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Diagnostic Report</Text>
      <Text style={styles.status}>Status: {report.status}</Text>

      <View style={styles.card}>
        <Text style={styles.deviceLine}>
          {summary.device.manufacturer} {summary.device.modelName}
        </Text>
        <Text style={styles.deviceMeta}>Serial: {summary.device.serialNumber ?? '—'}</Text>
      </View>

      <Text style={styles.sectionTitle}>Hardware</Text>
      <ResultLine label="Passed" value={summary.hardware.passedTests} />
      <ResultLine label="Failed" value={summary.hardware.failedTests} />

      <Text style={styles.sectionTitle}>Buttons</Text>
      <ResultLine label="Passed" value={summary.buttons.passedTests} />
      <ResultLine label="Failed" value={summary.buttons.failedTests} />

      <Text style={styles.sectionTitle}>Sensors &amp; Connectivity</Text>
      <ResultLine label="Passed" value={summary.sensorsAndConnectivity.passedTests} />
      <ResultLine label="Failed" value={summary.sensorsAndConnectivity.failedTests} />

      {summary.cosmetic ? (
        <>
          <Text style={styles.sectionTitle}>Cosmetic Grade</Text>
          <View style={styles.card}>
            <Text style={styles.grade}>{summary.cosmetic.finalGrade}</Text>
            {summary.cosmetic.wasOverridden ? (
              <Text style={styles.overridden}>Overridden by reviewer</Text>
            ) : null}
          </View>
        </>
      ) : null}

      {report.status === 'DRAFT' ? (
        <Pressable
          style={styles.button}
          disabled={finalizeMutation.isPending}
          onPress={() => finalizeMutation.mutate()}
        >
          <Text style={styles.buttonText}>Finalize Report</Text>
        </Pressable>
      ) : (
        <Pressable style={styles.button} onPress={() => navigation.navigate('SyncStatus')}>
          <Text style={styles.buttonText}>Done</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

function ResultLine({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.resultLine}>
      <Text style={styles.resultLabel}>{label}</Text>
      <Text style={styles.resultValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    padding: spacing.lg,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  title: {
    ...typography.heading,
    color: colors.textPrimary,
  },
  status: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  deviceLine: {
    ...typography.subheading,
    color: colors.textPrimary,
  },
  deviceMeta: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  sectionTitle: {
    ...typography.subheading,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  resultLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  resultLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  resultValue: {
    ...typography.body,
    color: colors.textPrimary,
  },
  grade: {
    ...typography.heading,
    fontSize: 32,
    color: colors.primary,
    textAlign: 'center',
  },
  overridden: {
    ...typography.caption,
    color: colors.warning,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  buttonText: {
    ...typography.subheading,
    color: colors.background,
  },
});
