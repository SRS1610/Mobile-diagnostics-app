import type { DeviceModel } from '@diagnostics/types';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';

import { api } from '../lib/api';
import { useSessionStore } from '../store/session.store';
import { colors, radii, spacing, typography } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'DeviceIntake'>;

export function DeviceIntakeScreen({ navigation }: Props) {
  const organizationId = useSessionStore((state) => state.activeOrganizationId)!;
  const [selectedModel, setSelectedModel] = useState<DeviceModel | null>(null);
  const [serialNumber, setSerialNumber] = useState('');
  const [imei, setImei] = useState('');
  const [color, setColor] = useState('');
  const [intakeNotes, setIntakeNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const deviceModelsQuery = useQuery({
    queryKey: ['device-models', organizationId],
    queryFn: () => api.deviceModels.list(organizationId, { pageSize: 50 }),
  });

  async function handleStartDiagnostics() {
    if (!selectedModel) return;
    setIsSubmitting(true);
    try {
      const device = await api.devices.create(organizationId, {
        deviceModelId: selectedModel.id,
        serialNumber: serialNumber || undefined,
        imei: imei || undefined,
        color: color || undefined,
        intakeNotes: intakeNotes || undefined,
      });
      const session = await api.diagnosticSessions.create(organizationId, { deviceId: device.id });
      navigation.navigate('DiagnosticsChecklist', { sessionId: session.id });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Device Intake</Text>
      <Text style={styles.label}>Device Model</Text>
      <FlatList
        horizontal
        data={deviceModelsQuery.data?.items ?? []}
        keyExtractor={(item) => item.id}
        style={styles.modelList}
        renderItem={({ item }) => (
          <Pressable
            style={[styles.modelChip, selectedModel?.id === item.id && styles.modelChipSelected]}
            onPress={() => setSelectedModel(item)}
          >
            <Text style={styles.modelChipText}>
              {item.manufacturer} {item.modelName}
            </Text>
          </Pressable>
        )}
      />

      <Text style={styles.label}>Serial Number</Text>
      <TextInput style={styles.input} value={serialNumber} onChangeText={setSerialNumber} />

      <Text style={styles.label}>IMEI</Text>
      <TextInput
        style={styles.input}
        value={imei}
        onChangeText={setImei}
        keyboardType="number-pad"
      />

      <Text style={styles.label}>Color</Text>
      <TextInput style={styles.input} value={color} onChangeText={setColor} />

      <Text style={styles.label}>Intake Notes</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        value={intakeNotes}
        onChangeText={setIntakeNotes}
        multiline
      />

      <Pressable
        style={[styles.button, (!selectedModel || isSubmitting) && styles.buttonDisabled]}
        disabled={!selectedModel || isSubmitting}
        onPress={handleStartDiagnostics}
      >
        <Text style={styles.buttonText}>Start Diagnostics</Text>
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
    marginBottom: spacing.lg,
  },
  label: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
    marginTop: spacing.sm,
  },
  modelList: {
    marginBottom: spacing.sm,
  },
  modelChip: {
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginRight: spacing.sm,
  },
  modelChipSelected: {
    backgroundColor: colors.primary,
  },
  modelChipText: {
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
  },
  multiline: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    ...typography.subheading,
    color: colors.background,
  },
});
