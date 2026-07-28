import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { AudioTestScreen } from '../screens/audio-test.screen';
import { ButtonTestScreen } from '../screens/button-test.screen';
import { CameraTestScreen } from '../screens/camera-test.screen';
import { ConnectivityTestScreen } from '../screens/connectivity-test.screen';
import { CosmeticCaptureScreen } from '../screens/cosmetic-capture.screen';
import { CosmeticResultsScreen } from '../screens/cosmetic-results.screen';
import { DeviceInfoScreen } from '../screens/device-info.screen';
import { DeviceIntakeScreen } from '../screens/device-intake.screen';
import { DiagnosticsChecklistScreen } from '../screens/diagnostics-checklist.screen';
import { FinalReportScreen } from '../screens/final-report.screen';
import { ManualReviewScreen } from '../screens/manual-review.screen';
import { OrgSelectScreen } from '../screens/org-select.screen';
import { SignInScreen } from '../screens/sign-in.screen';
import { SyncStatusScreen } from '../screens/sync-status.screen';
import { TouchscreenTestScreen } from '../screens/touchscreen-test.screen';
import { colors } from '../theme';
import type { RootStackParamList } from '../types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="SignIn"
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.textPrimary,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="SignIn" component={SignInScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="OrgSelect"
        component={OrgSelectScreen}
        options={{ title: 'Select Organization' }}
      />
      <Stack.Screen
        name="DeviceIntake"
        component={DeviceIntakeScreen}
        options={{ title: 'Device Intake' }}
      />
      <Stack.Screen
        name="DeviceInfo"
        component={DeviceInfoScreen}
        options={{ title: 'Device Info' }}
      />
      <Stack.Screen
        name="DiagnosticsChecklist"
        component={DiagnosticsChecklistScreen}
        options={{ title: 'Diagnostics' }}
      />
      <Stack.Screen
        name="TouchscreenTest"
        component={TouchscreenTestScreen}
        options={{ title: 'Touchscreen' }}
      />
      <Stack.Screen name="AudioTest" component={AudioTestScreen} options={{ title: 'Audio' }} />
      <Stack.Screen name="CameraTest" component={CameraTestScreen} options={{ title: 'Camera' }} />
      <Stack.Screen
        name="ConnectivityTest"
        component={ConnectivityTestScreen}
        options={{ title: 'Connectivity' }}
      />
      <Stack.Screen name="ButtonTest" component={ButtonTestScreen} options={{ title: 'Buttons' }} />
      <Stack.Screen
        name="CosmeticCapture"
        component={CosmeticCaptureScreen}
        options={{ title: 'Cosmetic Capture' }}
      />
      <Stack.Screen
        name="CosmeticResults"
        component={CosmeticResultsScreen}
        options={{ title: 'Cosmetic Results', headerBackVisible: false }}
      />
      <Stack.Screen
        name="ManualReview"
        component={ManualReviewScreen}
        options={{ title: 'Manual Review' }}
      />
      <Stack.Screen
        name="FinalReport"
        component={FinalReportScreen}
        options={{ title: 'Final Report' }}
      />
      <Stack.Screen
        name="SyncStatus"
        component={SyncStatusScreen}
        options={{ title: 'Sync Status' }}
      />
    </Stack.Navigator>
  );
}
