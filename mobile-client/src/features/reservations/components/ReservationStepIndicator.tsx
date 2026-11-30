// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — ReservationStepIndicator (v4: Nocturne Obsidian & Liquid Amber)
// Barra de pasos interactiva: 1 Fecha -> 2 Horario -> 3 Datos de contacto.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { Colors, NocturneColors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing, Radius } from '../../../theme/spacing';

const STEPS = ['Fecha', 'Horario', 'Datos'] as const;

interface ReservationStepIndicatorProps {
  currentStep: number;
}

export function ReservationStepIndicator({ currentStep }: ReservationStepIndicatorProps) {
  return (
    <View style={styles.stepsRow}>
      {STEPS.map((step, i) => {
        const isActive = i <= currentStep;
        return (
          <View key={step} style={styles.stepItem}>
            <View style={[styles.stepDot, isActive && styles.stepDotActive]}>
              <Text style={[styles.stepDotText, isActive && styles.stepDotTextActive]}>
                {i + 1}
              </Text>
            </View>
            <Text style={[styles.stepLabel, isActive && styles.stepLabelActive]}>
              {step}
            </Text>
            {i < STEPS.length - 1 && (
              <View style={[styles.stepConnector, i < currentStep && styles.stepConnectorActive]} />
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  stepsRow: {
    flexDirection:     'row',
    alignItems:        'center',
    justifyContent:    'space-between',
    paddingHorizontal: Spacing.sm,
    marginVertical:    Spacing.xs,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           6,
    flex:          1,
  },
  stepDot: {
    width:           24,
    height:          24,
    borderRadius:    12,
    backgroundColor: NocturneColors.surfaceContainerLow,
    borderWidth:     1,
    borderColor:     NocturneColors.borderSubtle,
    justifyContent:  'center',
    alignItems:      'center',
  },
  stepDotActive: {
    backgroundColor: Colors.primary,
    borderColor:     Colors.primary,
  },
  stepDotText: {
    ...Typography.labelSm,
    color:    NocturneColors.outline,
    fontSize: 10,
  },
  stepDotTextActive: {
    color:      '#240B00',
    fontWeight: '700',
  },
  stepLabel: {
    ...Typography.labelSm,
    color:         NocturneColors.outline,
    textTransform: 'capitalize',
    fontSize:      11,
  },
  stepLabelActive: {
    color:      NocturneColors.onSurface,
    fontWeight: '700',
  },
  stepConnector: {
    flex:            1,
    height:          2,
    backgroundColor: NocturneColors.surfaceContainerLow,
    marginHorizontal: 4,
  },
  stepConnectorActive: {
    backgroundColor: Colors.primary,
  },
});

export default React.memo(ReservationStepIndicator);
