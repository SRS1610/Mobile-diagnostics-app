import { GradingLevel } from '@diagnostics/types';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import { api } from '../lib/api';
import { useSessionStore } from '../store/session.store';
import { colors, radii, spacing, typography } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'ManualReview'>;

const GRADE_OPTIONS = Object.values(GradingLevel);

export function ManualReviewScreen({ route, navigation }: Props) {
  const { sessionId, inspectionId } = route.params;
  const organizationId = useSessionStore((state) => state.activeOrganizationId)!;
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [overrideGrade, setOverrideGrade] = useState<GradingLevel | null>(null);
  const [overrideReason, setOverrideReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const inspectionQuery = useQuery({
    queryKey: ['inspection', organizationId, inspectionId],
    queryFn: () => api.cosmeticInspections.getById(organizationId, inspectionId),
  });

  const inspection = inspectionQuery.data;
  if (!inspection) return null;

  function toggleDismissed(defectId: string) {
    setDismissed((prev) => {
      const next = new Set(prev);
      if (next.has(defectId)) next.delete(defectId);
      else next.add(defectId);
      return next;
    });
  }

  async function handleSubmit(decision: 'APPROVE' | 'OVERRIDE') {
    setIsSubmitting(true);
    try {
      await api.cosmeticInspections.review(organizationId, inspectionId, {
        decision,
        finalGrade: decision === 'OVERRIDE' ? (overrideGrade ?? undefined) : undefined,
        overrideReason: decision === 'OVERRIDE' ? overrideReason : undefined,
        dismissedDefectIds: [...dismissed],
      });
      navigation.navigate('FinalReport', { sessionId });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Manual Review</Text>
      <Text style={styles.subtitle}>
        AI suggested {inspection.aiPrediction?.suggestedGrade} at{' '}
        {Math.round((inspection.aiPrediction?.confidence ?? 0) * 100)}% confidence
      </Text>

      <Text style={styles.sectionTitle}>Dismiss False Positives</Text>
      {inspection.detectedDefects.map((defect) => (
        <View key={defect.id} style={styles.defectRow}>
          <View style={styles.defectText}>
            <Text style={styles.defectType}>
              {defect.defectType} · {defect.severity}
            </Text>
            <Text style={styles.defectConfidence}>
              {Math.round(defect.confidence * 100)}% confidence
            </Text>
          </View>
          <Switch
            value={dismissed.has(defect.id)}
            onValueChange={() => toggleDismissed(defect.id)}
          />
        </View>
      ))}

      <Text style={styles.sectionTitle}>Override Grade (optional)</Text>
      <View style={styles.gradeRow}>
        {GRADE_OPTIONS.map((grade) => (
          <Pressable
            key={grade}
            style={[styles.gradeChip, overrideGrade === grade && styles.gradeChipSelected]}
            onPress={() => setOverrideGrade(grade)}
          >
            <Text style={styles.gradeChipText}>{grade}</Text>
          </Pressable>
        ))}
      </View>
      {overrideGrade ? (
        <TextInput
          style={styles.input}
          placeholder="Reason for override"
          placeholderTextColor={colors.textSecondary}
          value={overrideReason}
          onChangeText={setOverrideReason}
        />
      ) : null}

      <Pressable
        style={styles.button}
        disabled={isSubmitting}
        onPress={() => handleSubmit(overrideGrade ? 'OVERRIDE' : 'APPROVE')}
      >
        <Text style={styles.buttonText}>
          {overrideGrade ? 'Submit Override' : 'Approve AI Grade'}
        </Text>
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
  sectionTitle: {
    ...typography.subheading,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  defectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radii.sm,
    padding: spacing.sm,
    marginBottom: spacing.xs,
  },
  defectText: {
    flex: 1,
  },
  defectType: {
    ...typography.body,
    color: colors.textPrimary,
  },
  defectConfidence: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  gradeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  gradeChip: {
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  gradeChipSelected: {
    backgroundColor: colors.primary,
  },
  gradeChipText: {
    ...typography.body,
    color: colors.textPrimary,
  },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
    color: colors.textPrimary,
    marginTop: spacing.sm,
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
