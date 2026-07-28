import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '../theme';
import type { RootStackParamList, RootStackRouteName } from '../types';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Temporary body for every route below until Batch 15 lands the real
 * screens (apps/mobile/src/screens/*). The navigator/route table itself is
 * final — only these placeholder bodies get swapped out.
 */
function createPlaceholderScreen(title: string) {
  return function PlaceholderScreen() {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>Screen not yet implemented</Text>
      </View>
    );
  };
}

const ROUTE_TITLES: Record<RootStackRouteName, string> = {
  SignIn: 'Sign In',
  OrgSelect: 'Select Organization',
  DeviceIntake: 'Device Intake',
  DeviceInfo: 'Device Info',
  DiagnosticsChecklist: 'Diagnostics Checklist',
  TouchscreenTest: 'Touchscreen Test',
  AudioTest: 'Audio Test',
  CameraTest: 'Camera Test',
  ConnectivityTest: 'Connectivity Test',
  ButtonTest: 'Button Test',
  CosmeticCapture: 'Cosmetic Capture',
  CosmeticResults: 'Cosmetic Results',
  ManualReview: 'Manual Review',
  FinalReport: 'Final Report',
  SyncStatus: 'Sync Status',
};

export function RootNavigator() {
  return (
    <Stack.Navigator initialRouteName="SignIn" screenOptions={{ headerShown: true }}>
      {(Object.keys(ROUTE_TITLES) as RootStackRouteName[]).map((name) => (
        <Stack.Screen
          key={name}
          name={name}
          component={createPlaceholderScreen(ROUTE_TITLES[name])}
        />
      ))}
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: spacing.lg,
  },
  title: {
    ...typography.heading,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
  },
});
