import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { api } from '../lib/api';
import { CAPTURE_GUIDE_STEPS } from '../modules/cosmetic/capture-guide';
import { cosmeticUploadService } from '../modules/cosmetic/upload.service';
import { useSessionStore } from '../store/session.store';
import { colors, radii, spacing, typography } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'CosmeticCapture'>;

export function CosmeticCaptureScreen({ route, navigation }: Props) {
  const { sessionId } = route.params;
  const organizationId = useSessionStore((state) => state.activeOrganizationId)!;
  const [permission, requestPermission] = useCameraPermissions();
  const [stepIndex, setStepIndex] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const cameraRef = useRef<CameraView | null>(null);

  const step = CAPTURE_GUIDE_STEPS[stepIndex];

  if (!permission) return null;
  if (!permission.granted) {
    return (
      <View style={styles.centered}>
        <Text style={styles.instructions}>Camera permission is required for cosmetic capture.</Text>
        <Pressable style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Grant Permission</Text>
        </Pressable>
      </View>
    );
  }

  if (!step) return null;

  async function handleCapture() {
    if (!step) return;
    const photo = await cameraRef.current?.takePictureAsync({ quality: 0.85 });
    if (!photo) return;

    setIsUploading(true);
    try {
      await cosmeticUploadService.uploadCapturedImage({
        organizationId,
        sessionId,
        pose: step.pose,
        localUri: photo.uri,
        width: photo.width,
        height: photo.height,
      });

      if (stepIndex + 1 < CAPTURE_GUIDE_STEPS.length) {
        setStepIndex(stepIndex + 1);
      } else {
        const captureSet = await api.imageCapture.getForSession(organizationId, sessionId);
        const inspection = await api.cosmeticInspections.trigger(organizationId, captureSet.id);
        navigation.navigate('CosmeticResults', { sessionId, inspectionId: inspection.id });
      }
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.step}>
        Step {step.stepNumber} of {step.totalSteps}
      </Text>
      <Text style={styles.title}>{step.title}</Text>
      <Text style={styles.instructions}>{step.description}</Text>

      <CameraView ref={cameraRef} style={styles.camera} facing="back" />

      <Pressable style={styles.button} onPress={handleCapture} disabled={isUploading}>
        {isUploading ? (
          <ActivityIndicator color={colors.background} />
        ) : (
          <Text style={styles.buttonText}>Capture &amp; Upload</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  step: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  title: {
    ...typography.heading,
    color: colors.textPrimary,
  },
  instructions: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  camera: {
    flex: 1,
    borderRadius: radii.md,
    marginBottom: spacing.md,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    padding: spacing.md,
    alignItems: 'center',
  },
  buttonText: {
    ...typography.subheading,
    color: colors.background,
  },
});
