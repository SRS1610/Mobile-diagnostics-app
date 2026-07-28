import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { api } from '../lib/api';
import { getDeviceInfoSnapshot } from '../modules/diagnostics/adapters/device-info.adapter';
import { useSessionStore } from '../store/session.store';
import { colors, radii, spacing, typography } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'DeviceInfo'>;

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

export function DeviceInfoScreen({ route }: Props) {
  const { deviceId } = route.params;
  const organizationId = useSessionStore((state) => state.activeOrganizationId)!;

  const deviceQuery = useQuery({
    queryKey: ['device', organizationId, deviceId],
    queryFn: () => api.devices.getById(organizationId, deviceId),
  });

  const snapshotQuery = useQuery({
    queryKey: ['device-snapshot', deviceId],
    queryFn: getDeviceInfoSnapshot,
  });

  const device = deviceQuery.data;
  const snapshot = snapshotQuery.data;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.sectionTitle}>Intake Record</Text>
      {device ? (
        <View style={styles.card}>
          <InfoRow label="Manufacturer" value={device.deviceModel.manufacturer} />
          <InfoRow label="Model" value={device.deviceModel.modelName} />
          <InfoRow label="Serial Number" value={device.serialNumber ?? '—'} />
          <InfoRow label="IMEI" value={device.imei ?? '—'} />
          <InfoRow label="Color" value={device.color ?? '—'} />
        </View>
      ) : (
        <Text style={styles.muted}>Loading intake record…</Text>
      )}

      <Text style={styles.sectionTitle}>Live Device Snapshot</Text>
      {snapshot ? (
        <View style={styles.card}>
          <InfoRow label="OS" value={`${snapshot.osName ?? '—'} ${snapshot.osVersion ?? ''}`} />
          <InfoRow label="Reported Model" value={snapshot.modelName ?? '—'} />
          <InfoRow
            label="Battery"
            value={snapshot.batteryLevel !== null ? `${snapshot.batteryLevel}%` : '—'}
          />
        </View>
      ) : (
        <Text style={styles.muted}>Reading device sensors…</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    padding: spacing.lg,
  },
  sectionTitle: {
    ...typography.subheading,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  rowLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  rowValue: {
    ...typography.body,
    color: colors.textPrimary,
  },
  muted: {
    ...typography.body,
    color: colors.textSecondary,
  },
});
