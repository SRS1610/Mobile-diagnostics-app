import type { AuthMembership } from '@diagnostics/types';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { api } from '../lib/api';
import { useSessionStore } from '../store/session.store';
import { colors, radii, spacing, typography } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'OrgSelect'>;

export function OrgSelectScreen({ navigation }: Props) {
  const memberships = useSessionStore((state) => state.memberships);
  const setActiveOrganization = useSessionStore((state) => state.setActiveOrganization);
  const [selectingId, setSelectingId] = useState<string | null>(null);

  async function handleSelect(membership: AuthMembership) {
    setSelectingId(membership.organizationId);
    try {
      const { tokens } = await api.auth.selectOrganization(membership.organizationId);
      await setActiveOrganization(membership.organizationId, tokens);
      navigation.reset({ index: 0, routes: [{ name: 'DeviceIntake' }] });
    } finally {
      setSelectingId(null);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Select Organization</Text>
      <FlatList
        data={memberships}
        keyExtractor={(item) => item.organizationId}
        renderItem={({ item }) => (
          <Pressable
            style={styles.row}
            disabled={selectingId !== null}
            onPress={() => handleSelect(item)}
          >
            <Text style={styles.orgName}>{item.organizationName}</Text>
            <Text style={styles.role}>{item.role}</Text>
          </Pressable>
        )}
      />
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
    marginBottom: spacing.lg,
  },
  row: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orgName: {
    ...typography.subheading,
    color: colors.textPrimary,
  },
  role: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});
