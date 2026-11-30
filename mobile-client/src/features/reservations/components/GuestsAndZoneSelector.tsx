// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — GuestsAndZoneSelector (v4: Nocturne Obsidian & Liquid Amber)
// Contador táctil de personas con respuesta háptica y selector de zona (Interior/Exterior/Barra).
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Users, Minus, Plus, Home, Trees, Wine } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

import { Colors, NocturneColors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing, Radius } from '../../../theme/spacing';

export type ZoneType = 'indoor' | 'outdoor' | 'bar';

const ZONES = [
  { id: 'indoor'  as ZoneType, label: 'Interior', Icon: Home  },
  { id: 'outdoor' as ZoneType, label: 'Exterior', Icon: Trees },
  { id: 'bar'     as ZoneType, label: 'Barra',    Icon: Wine  },
] as const;

interface GuestsAndZoneSelectorProps {
  guests:        number;
  onGuestsChange:(n: number) => void;
  preferredZone: ZoneType | null;
  onZoneChange:  (zone: ZoneType | null) => void;
}

export function GuestsAndZoneSelector({
  guests,
  onGuestsChange,
  preferredZone,
  onZoneChange,
}: GuestsAndZoneSelectorProps) {
  const handleDecrement = () => {
    if (guests > 1) {
      try { Haptics.selectionAsync(); } catch {}
      onGuestsChange(guests - 1);
    }
  };

  const handleIncrement = () => {
    if (guests < 20) {
      try { Haptics.selectionAsync(); } catch {}
      onGuestsChange(guests + 1);
    }
  };

  const handleZonePress = (zoneId: ZoneType) => {
    try { Haptics.selectionAsync(); } catch {}
    onZoneChange(preferredZone === zoneId ? null : zoneId);
  };

  return (
    <View style={styles.container}>
      {/* Selector de personas */}
      <View style={styles.field}>
        <Text style={styles.label}>Cantidad de personas</Text>
        <View style={styles.stepperContainer}>
          <View style={styles.iconWrap}>
            <Users size={18} color={Colors.primary} />
          </View>
          <View style={styles.stepperControl}>
            <TouchableOpacity
              style={[styles.stepBtn, guests <= 1 && styles.stepBtnDisabled]}
              onPress={handleDecrement}
              disabled={guests <= 1}
              accessibilityRole="button"
              accessibilityLabel="Menos comensales"
            >
              <Minus size={18} color={guests > 1 ? NocturneColors.onSurface : NocturneColors.outline} />
            </TouchableOpacity>
            <View style={styles.guestCountWrap}>
              <Text style={styles.guestCount}>{guests}</Text>
              <Text style={styles.guestLabel}>persona{guests > 1 ? 's' : ''}</Text>
            </View>
            <TouchableOpacity
              style={[styles.stepBtn, guests >= 20 && styles.stepBtnDisabled]}
              onPress={handleIncrement}
              disabled={guests >= 20}
              accessibilityRole="button"
              accessibilityLabel="Más comensales"
            >
              <Plus size={18} color={guests < 20 ? NocturneColors.onSurface : NocturneColors.outline} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Selector de zona */}
      <View style={styles.field}>
        <Text style={styles.label}>Zona preferida (opcional)</Text>
        <View style={styles.zoneRow}>
          {ZONES.map(({ id, label, Icon }) => {
            const isSelected = preferredZone === id;
            return (
              <TouchableOpacity
                key={id}
                style={[styles.zoneChip, isSelected && styles.zoneChipActive]}
                onPress={() => handleZonePress(id)}
                activeOpacity={0.75}
              >
                <Icon
                  size={16}
                  color={isSelected ? Colors.primary : NocturneColors.onSurfaceVariant}
                />
                <Text style={[styles.zoneLabel, isSelected && styles.zoneLabelActive]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.md,
  },
  field: {
    gap: Spacing.xs,
  },
  label: {
    ...Typography.labelMd,
    color:         NocturneColors.onSurfaceVariant,
    letterSpacing: 0.2,
  },
  stepperContainer: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             10,
  },
  iconWrap: {
    width:           44,
    height:          44,
    borderRadius:    Radius.md,
    backgroundColor: NocturneColors.surfaceContainerLow,
    borderWidth:     1,
    borderColor:     NocturneColors.borderSubtle,
    justifyContent:  'center',
    alignItems:      'center',
  },
  stepperControl: {
    flex:            1,
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'space-between',
    backgroundColor: NocturneColors.surfaceContainerLow,
    borderRadius:    Radius.md,
    borderWidth:     1,
    borderColor:     NocturneColors.borderSubtle,
    paddingHorizontal: 8,
    height:          44,
  },
  stepBtn: {
    width:           36,
    height:          36,
    borderRadius:    Radius.sm,
    justifyContent:  'center',
    alignItems:      'center',
  },
  stepBtnDisabled: {
    opacity: 0.35,
  },
  guestCountWrap: {
    flexDirection: 'row',
    alignItems:    'baseline',
    gap:           6,
  },
  guestCount: {
    ...Typography.headlineSm,
    color:      NocturneColors.onSurface,
    fontWeight: '700',
  },
  guestLabel: {
    ...Typography.bodySm,
    color: NocturneColors.onSurfaceVariant,
  },
  zoneRow: {
    flexDirection: 'row',
    gap:           8,
  },
  zoneChip: {
    flex:            1,
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'center',
    gap:             6,
    paddingVertical: 10,
    backgroundColor: NocturneColors.surfaceContainerLow,
    borderRadius:    Radius.md,
    borderWidth:     1,
    borderColor:     NocturneColors.borderSubtle,
  },
  zoneChipActive: {
    backgroundColor: NocturneColors.surfaceContainerHigh,
    borderColor:     Colors.primary,
    shadowColor:     Colors.primary,
    shadowOffset:    { width: 0, height: 2 },
    shadowOpacity:   0.3,
    shadowRadius:    4,
    elevation:       2,
  },
  zoneLabel: {
    ...Typography.labelMd,
    color: NocturneColors.onSurfaceVariant,
  },
  zoneLabelActive: {
    color:      Colors.primary,
    fontWeight: '700',
  },
});

export default React.memo(GuestsAndZoneSelector);
