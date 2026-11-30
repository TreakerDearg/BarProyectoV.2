// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — TimeSlotSelector (v4: Nocturne Obsidian & Liquid Amber)
// Grilla interactiva de turnos y horarios disponibles con aviso amigable si está completo.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Clock, AlertCircle } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

import { Colors, NocturneColors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing, Radius } from '../../../theme/spacing';
import { NSkeleton } from '../../../components/shared/NSkeleton';
import type { TimeSlotDTO } from '../../../types/api';

interface TimeSlotSelectorProps {
  slots:        TimeSlotDTO[];
  selectedSlot: TimeSlotDTO | null;
  onSelectSlot: (slot: TimeSlotDTO) => void;
  loading:      boolean;
  hasDate:      boolean;
}

function formatSlotTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-AR', {
    hour:   '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function TimeSlotSelector({
  slots,
  selectedSlot,
  onSelectSlot,
  loading,
  hasDate,
}: TimeSlotSelectorProps) {
  if (!hasDate) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>
          Elegí una fecha para consultar los turnos disponibles en el lounge.
        </Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.label}>Consultando disponibilidad...</Text>
        <View style={styles.skeletonGrid}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <NSkeleton key={i} width="31%" height={44} radius={Radius.md} />
          ))}
        </View>
      </View>
    );
  }

  if (slots.length === 0) {
    return (
      <View style={styles.noSlotsCard}>
        <View style={styles.warningHeader}>
          <AlertCircle size={18} color={Colors.warning} />
          <Text style={styles.warningTitle}>Sin disponibilidad en este turno</Text>
        </View>
        <Text style={styles.warningText}>
          No quedan mesas libres para esa fecha y cantidad de personas. Probá seleccionando otro día o ajustando la cantidad de invitados.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Horarios disponibles</Text>
      <View style={styles.slotsGrid}>
        {slots.map((slot) => {
          const isSelected = selectedSlot?.startTime === slot.startTime;
          const isAvailable = slot.available !== false;

          return (
            <TouchableOpacity
              key={slot.startTime}
              style={[
                styles.slotChip,
                isSelected && styles.slotChipActive,
                !isAvailable && styles.slotChipDisabled,
              ]}
              disabled={!isAvailable}
              onPress={() => {
                try { Haptics.selectionAsync(); } catch {}
                onSelectSlot(slot);
              }}
              activeOpacity={0.75}
            >
              <Clock
                size={13}
                color={isSelected ? '#240B00' : isAvailable ? Colors.primary : NocturneColors.outline}
              />
              <Text
                style={[
                  styles.slotText,
                  isSelected && styles.slotTextActive,
                  !isAvailable && styles.slotTextDisabled,
                ]}
              >
                {formatSlotTime(slot.startTime)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.xs,
  },
  label: {
    ...Typography.labelMd,
    color:         NocturneColors.onSurfaceVariant,
    letterSpacing: 0.2,
  },
  emptyContainer: {
    paddingVertical: Spacing.sm,
  },
  emptyText: {
    ...Typography.bodySm,
    color:     NocturneColors.outline,
    fontStyle: 'italic',
  },
  loadingContainer: {
    gap: Spacing.xs,
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap:      'wrap',
    gap:           8,
    marginTop:     4,
  },
  noSlotsCard: {
    backgroundColor: NocturneColors.surfaceContainerLow,
    borderRadius:    Radius.lg,
    padding:         Spacing.md,
    borderWidth:     1,
    borderColor:     NocturneColors.warningBorder,
    gap:             6,
  },
  warningHeader: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           8,
  },
  warningTitle: {
    ...Typography.titleMd,
    color:      Colors.warning,
    fontWeight: '600',
    fontSize:   14,
  },
  warningText: {
    ...Typography.bodySm,
    color:      NocturneColors.onSurfaceVariant,
    lineHeight: 18,
  },
  slotsGrid: {
    flexDirection: 'row',
    flexWrap:      'wrap',
    gap:           8,
    marginTop:     4,
  },
  slotChip: {
    width:           '31%',
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'center',
    gap:             6,
    paddingVertical: 12,
    backgroundColor: NocturneColors.surfaceContainerLow,
    borderRadius:    Radius.md,
    borderWidth:     1,
    borderColor:     NocturneColors.borderSubtle,
  },
  slotChipActive: {
    backgroundColor: Colors.primary,
    borderColor:     Colors.primary,
    shadowColor:     Colors.primary,
    shadowOffset:    { width: 0, height: 2 },
    shadowOpacity:   0.45,
    shadowRadius:    6,
    elevation:       4,
  },
  slotChipDisabled: {
    opacity: 0.35,
  },
  slotText: {
    ...Typography.labelMd,
    color:      NocturneColors.onSurface,
    fontWeight: '600',
  },
  slotTextActive: {
    color:      '#240B00',
    fontWeight: '700',
  },
  slotTextDisabled: {
    color: NocturneColors.outline,
  },
});

export default React.memo(TimeSlotSelector);
