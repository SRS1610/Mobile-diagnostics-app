import { Role } from '@diagnostics/types';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api } from '../lib/api';
import { useSessionStore } from '../store/session.store';
import { colors, radii, spacing, typography } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'CosmeticResults'>;

const IN_PROGRESS_STATUSES = new Set(['PENDING', 'PROCESSING']);

export function CosmeticResultsScreen({ route, navigation }: Props) {
  const { sessionId, inspectionId } = route.params;
  const organizationId = useSessionStore((state) => state.activeOrganizationId)!;
  const memberships = useSessionStore((state) => state.memberships);
  const currentRole = memberships.find((m) => m.organizationId === organizationId)?.role;

  const inspectionQuery = useQuery({
    queryKey: ['inspection', organizationId, inspectionId],
    queryFn: () => api.cosmeticInspections.getById(organizationId, inspectionId),
    refetchInterval: (query) =>
      query.state.data && IN_PROGRESS_STATUSES.has(query.state.data.status) ? 2000 : false,
  });

  const inspection = inspectionQuery.data;

  if (!inspection || IN_PROGRESS_STATUSES.has(inspection.status)) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.instructions}>Running AI cosmetic inspection…</Text>
      </View>
    );
  }

  if (inspection.status === 'FAILED') {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Inspection failed: {inspection.failureReason}</Text>
        <Pressable style={styles.button} onPress={() => navigation.goBack()}>
          <Text style={styles.buttonText}>Back</Text>
        </Pressable>
      </View>
    );
  }

  const prediction = inspection.aiPrediction;
  const canReview = currentRole === Role.REVIEWER || currentRole === Role.ORG_ADMIN;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Cosmetic Inspection Results</Text>

      {prediction ? (
        <View style={styles.card}>
          <Text style={styles.grade}>{prediction.suggestedGrade}</Text>
          <Text style={styles.confidence}>
            AI confidence: {Math.round(prediction.confidence * 100)}%
          </Text>
          {prediction.requiresReview ? (
            <Text style={styles.reviewFlag}>Low confidence — requires human review</Text>
          ) : null}
        </View>
      ) : null}

      <Text style={styles.sectionTitle}>
        Detected Defects ({inspection.detectedDefects.length})
      </Text>
      {inspection.detectedDefects.map((defect) => (
        <View key={defect.id} style={styles.defectRow}>
          <Text style={styles.defectType}>{defect.defectType}</Text>
          <Text style={styles.defectSeverity}>{defect.severity}</Text>
          <Text style={styles.defectConfidence}>{Math.round(defect.confidence * 100)}%</Text>
        </View>
      ))}

      {canReview ? (
        <Pressable
          style={styles.button}
          onPress={() => navigation.navigate('ManualReview', { sessionId, inspectionId })}
        >
          <Text style={styles.buttonText}>Review &amp; Grade</Text>
        </Pressable>
      ) : (
        <Pressable
          style={styles.button}
          onPress={() => navigation.navigate('FinalReport', { sessionId })}
        >
          <Text style={styles.buttonText}>Continue to Report</Text>
        </Pressable>
      )}
    </ScrollView>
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
    padding: spacing.lg,
  },
  title: {
    ...typography.heading,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.lg,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  grade: {
    ...typography.heading,
    fontSize: 40,
    color: colors.primary,
  },
  confidence: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  reviewFlag: {
    ...typography.caption,
    color: colors.warning,
    marginTop: spacing.sm,
  },
  sectionTitle: {
    ...typography.subheading,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  defectRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radii.sm,
    padding: spacing.sm,
    marginBottom: spacing.xs,
  },
  defectType: {
    ...typography.body,
    color: colors.textPrimary,
  },
  defectSeverity: {
    ...typography.body,
    color: colors.textSecondary,
  },
  defectConfidence: {
    ...typography.body,
    color: colors.textSecondary,
  },
  instructions: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.md,
  },
  errorText: {
    ...typography.body,
    color: colors.danger,
    marginBottom: spacing.md,
    textAlign: 'center',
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
