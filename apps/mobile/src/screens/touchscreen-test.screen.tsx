import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useRef, useState } from 'react';
import { Dimensions, PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';

import { touchscreenAdapter } from '../modules/diagnostics/adapters/touchscreen.adapter';
import { diagnosticEngine } from '../modules/diagnostics/diagnostic-engine';
import type { TestRunResult } from '../modules/diagnostics/types';
import { useSessionStore } from '../store/session.store';
import { colors, radii, spacing, typography } from '../theme';
import type { RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'TouchscreenTest'>;

const GRID_COLUMNS = 4;
const GRID_ROWS = 6;
const TOTAL_ZONES = GRID_COLUMNS * GRID_ROWS;

export function TouchscreenTestScreen({ route, navigation }: Props) {
  const { sessionId } = route.params;
  const organizationId = useSessionStore((state) => state.activeOrganizationId)!;
  const [touchedZones, setTouchedZones] = useState<Set<number>>(new Set());
  const [autoResult, setAutoResult] = useState<TestRunResult | null>(null);
  const startedAtRef = useRef(new Date().toISOString());
  const gridSize = useRef({ width: Dimensions.get('window').width - spacing.lg * 2, height: 480 });

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderMove: (_event, gesture) => {
          const { width, height } = gridSize.current;
          const col = Math.floor((gesture.moveX / width) * GRID_COLUMNS);
          const row = Math.floor((gesture.moveY - 200) / (height / GRID_ROWS));
          if (col < 0 || col >= GRID_COLUMNS || row < 0 || row >= GRID_ROWS) return;
          const zoneIndex = row * GRID_COLUMNS + col;
          setTouchedZones((prev) => (prev.has(zoneIndex) ? prev : new Set(prev).add(zoneIndex)));
        },
      }),
    [],
  );

  async function handleFinishDrawing() {
    const ratio = touchedZones.size / TOTAL_ZONES;
    const result = await touchscreenAdapter.run({
      touchedZoneRatio: ratio,
      deadZoneCount: TOTAL_ZONES - touchedZones.size,
    });
    setAutoResult(result);
  }

  async function handleConfirm(passed: boolean) {
    if (!autoResult) return;
    const finalResult = touchscreenAdapter.confirm(autoResult, passed);
    await diagnosticEngine.submitResult({
      organizationId,
      sessionId,
      category: 'HARDWARE',
      testKey: touchscreenAdapter.key,
      executionMode: 'HYBRID',
      result: finalResult,
      startedAt: startedAtRef.current,
      operatorConfirmed: true,
    });
    navigation.goBack();
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Touchscreen Test</Text>
      <Text style={styles.instructions}>{touchscreenAdapter.instructions}</Text>

      <View
        style={styles.grid}
        {...panResponder.panHandlers}
        onLayout={(event) => {
          gridSize.current = {
            width: event.nativeEvent.layout.width,
            height: event.nativeEvent.layout.height,
          };
        }}
      >
        {Array.from({ length: TOTAL_ZONES }).map((_, index) => (
          <View key={index} style={[styles.zone, touchedZones.has(index) && styles.zoneTouched]} />
        ))}
      </View>

      <Text style={styles.progress}>
        {touchedZones.size} / {TOTAL_ZONES} zones touched
      </Text>

      {!autoResult ? (
        <Pressable style={styles.button} onPress={handleFinishDrawing}>
          <Text style={styles.buttonText}>Evaluate Coverage</Text>
        </Pressable>
      ) : (
        <View style={styles.confirmRow}>
          <Pressable style={[styles.button, styles.passButton]} onPress={() => handleConfirm(true)}>
            <Text style={styles.buttonText}>Pass</Text>
          </Pressable>
          <Pressable
            style={[styles.button, styles.failButton]}
            onPress={() => handleConfirm(false)}
          >
            <Text style={styles.buttonText}>Fail</Text>
          </Pressable>
        </View>
      )}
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
  instructions: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  grid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
  },
  zone: {
    width: `${100 / GRID_COLUMNS}%`,
    height: `${100 / GRID_ROWS}%`,
    borderWidth: 1,
    borderColor: colors.border,
  },
  zoneTouched: {
    backgroundColor: colors.primary,
  },
  progress: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    marginVertical: spacing.sm,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    padding: spacing.md,
    alignItems: 'center',
    flex: 1,
  },
  confirmRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  passButton: {
    backgroundColor: colors.success,
  },
  failButton: {
    backgroundColor: colors.danger,
  },
  buttonText: {
    ...typography.subheading,
    color: colors.background,
  },
});
