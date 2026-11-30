// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — OrderTipSelector (v4: Nocturne Obsidian & Liquid Amber)
// Selector táctil de propinas para el servicio con respuesta háptica.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import * as Haptics from 'expo-haptics';

import { Colors, NocturneColors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing, Radius } from '../../../theme/spacing';

const TIP_OPTIONS = [0, 5, 10, 15, 20] as const;

interface OrderTipSelectorProps {
  tipPercent:  number;
  onSelectTip: (pct: number) => void;
}

export function OrderTipSelector({ tipPercent, onSelectTip }: OrderTipSelectorProps) {
  const handlePress = (pct: number) => {
    try { Haptics.selectionAsync(); } catch {}
    onSelectTip(pct);
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Propina para el servicio</Text>
      <View style={styles.row}>
        {TIP_OPTIONS.map((pct) => {
          const isActive = tipPercent === pct;
          return (
            <TouchableOpacity
              key={pct}
              style={[styles.chip, isActive && styles.chipActive]}
              onPress={() => handlePress(pct)}
              activeOpacity={0.75}
              accessibilityRole="radio"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={pct === 0 ? 'Sin propina' : `Propina del ${pct} por ciento`}
            >
              <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                {pct === 0 ? 'Sin' : `${pct}%`}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: NocturneColors.surfaceContainer,
    borderRadius:    Radius.xl,
    padding:         Spacing.md,
    borderWidth:     1,
    borderColor:     NocturneColors.borderSubtle,
    gap:             Spacing.sm,
  },
  title: {
    ...Typography.labelMd,
    color:         NocturneColors.onSurfaceVariant,
    letterSpacing: 0.2,
  },
  row: {
    flexDirection:   'row',
    justifyContent: 'space-between',
    gap:             8,
  },
  chip: {
    flex:            1,
    paddingVertical: 10,
    borderRadius:    Radius.full,
    alignItems:      'center',
    justifyContent:  'center',
    backgroundColor: NocturneColors.surfaceContainerLow,
    borderWidth:     1,
    borderColor:     NocturneColors.borderSubtle,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor:     Colors.primary,
    shadowColor:     Colors.primary,
    shadowOffset:    { width: 0, height: 2 },
    shadowOpacity:   0.45,
    shadowRadius:    6,
    elevation:       4,
  },
  chipText: {
    ...Typography.labelMd,
    color:      NocturneColors.onSurfaceVariant,
    fontWeight: '600',
  },
  chipTextActive: {
    color:      '#240B00',
    fontWeight: '700',
  },
});

export default React.memo(OrderTipSelector);
