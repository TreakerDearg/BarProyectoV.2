// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — QuickDatePicker (v4: Nocturne Obsidian & Liquid Amber)
// Selector de fecha ágil para móvil con chips de acceso rápido ("Hoy", "Mañana", fin de semana).
// ─────────────────────────────────────────────────────────────────────────────

import React, { useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Platform,
} from 'react-native';
import DateTimePicker, { type DateTimePickerChangeEvent } from '@react-native-community/datetimepicker';
import { CalendarDays, ChevronDown } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

import { Colors, NocturneColors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing, Radius } from '../../../theme/spacing';
import { NButton } from '../../../components/shared/NButton';

interface QuickDatePickerProps {
  selectedDate:   Date | null;
  onSelectDate:   (date: Date) => void;
  showDatePicker: boolean;
  onOpenPicker:   () => void;
  onClosePicker:  () => void;
}

function formatDateDisplay(d: Date): string {
  return d.toLocaleDateString('es-AR', {
    weekday: 'short',
    day:     'numeric',
    month:   'short',
  });
}

function isSameDay(d1: Date, d2: Date) {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
}

export function QuickDatePicker({
  selectedDate,
  onSelectDate,
  showDatePicker,
  onOpenPicker,
  onClosePicker,
}: QuickDatePickerProps) {
  const minDate = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const maxDate = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 3);
    return d;
  }, []);

  // Chips de atajo rápido para los próximos 5 días
  const quickDays = useMemo(() => {
    const days: Array<{ label: string; date: Date }> = [];
    const today = new Date();

    for (let i = 0; i < 5; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      let label = d.toLocaleDateString('es-AR', { weekday: 'short' });
      if (i === 0) label = 'Hoy';
      if (i === 1) label = 'Mañana';
      days.push({ label, date: d });
    }
    return days;
  }, []);

  const handleQuickSelect = (date: Date) => {
    try { Haptics.selectionAsync(); } catch {}
    onSelectDate(date);
  };

  const handleDateValueChange = (
    _event: DateTimePickerChangeEvent,
    date?: Date
  ) => {
    if (date) {
      try { Haptics.selectionAsync(); } catch {}
      onSelectDate(date);
    }
    if (Platform.OS === 'android') {
      onClosePicker();
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Fecha de reserva</Text>

      {/* Selector desplegable estilizado */}
      <TouchableOpacity
        style={styles.pickerBtn}
        onPress={onOpenPicker}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={selectedDate ? `Fecha elegida: ${formatDateDisplay(selectedDate)}` : 'Elegí una fecha'}
      >
        <CalendarDays size={18} color={Colors.primary} />
        <Text style={[styles.pickerBtnText, !selectedDate && styles.placeholder]}>
          {selectedDate ? formatDateDisplay(selectedDate) : 'Elegí una fecha'}
        </Text>
        <ChevronDown size={16} color={NocturneColors.outline} />
      </TouchableOpacity>

      {/* Atajos táctiles en carrusel horizontal */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.quickScroll}
      >
        {quickDays.map(({ label, date }) => {
          const isSelected = selectedDate ? isSameDay(selectedDate, date) : false;
          return (
            <TouchableOpacity
              key={date.toISOString()}
              style={[styles.quickChip, isSelected && styles.quickChipActive]}
              onPress={() => handleQuickSelect(date)}
              activeOpacity={0.75}
            >
              <Text style={[styles.quickDayText, isSelected && styles.quickTextActive]}>
                {label}
              </Text>
              <Text style={[styles.quickDateNumber, isSelected && styles.quickTextActive]}>
                {date.getDate()}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* DateTimePicker nativo */}
      {showDatePicker && (
        <DateTimePicker
          value={selectedDate ?? new Date()}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          minimumDate={minDate}
          maximumDate={maxDate}
          locale="es-AR"
          themeVariant="dark"
          accentColor={Colors.primary}
          onValueChange={handleDateValueChange}
          onDismiss={onClosePicker}
        />
      )}

      {showDatePicker && Platform.OS === 'ios' && (
        <NButton
          label="Confirmar fecha"
          onPress={onClosePicker}
          variant="ghost"
          size="sm"
          fullWidth
        />
      )}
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
  pickerBtn: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             10,
    backgroundColor: NocturneColors.surfaceContainerLow,
    borderRadius:    Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical:   12,
    borderWidth:     1,
    borderColor:     NocturneColors.borderSubtle,
  },
  pickerBtnText: {
    ...Typography.bodyMd,
    flex:       1,
    color:      NocturneColors.onSurface,
    fontWeight: '500',
  },
  placeholder: {
    color: NocturneColors.outline,
  },
  quickScroll: {
    gap:        Spacing.xs,
    paddingTop: 4,
  },
  quickChip: {
    minWidth:        62,
    alignItems:      'center',
    justifyContent:  'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius:    Radius.md,
    backgroundColor: NocturneColors.surfaceContainerLow,
    borderWidth:     1,
    borderColor:     NocturneColors.borderSubtle,
    gap:             2,
  },
  quickChipActive: {
    backgroundColor: NocturneColors.surfaceContainerHigh,
    borderColor:     Colors.primary,
    shadowColor:     Colors.primary,
    shadowOffset:    { width: 0, height: 2 },
    shadowOpacity:   0.35,
    shadowRadius:    6,
    elevation:       3,
  },
  quickDayText: {
    ...Typography.labelSm,
    color:         NocturneColors.onSurfaceVariant,
    fontSize:      10,
    textTransform: 'capitalize',
  },
  quickDateNumber: {
    ...Typography.titleMd,
    color:      NocturneColors.onSurface,
    fontWeight: '700',
  },
  quickTextActive: {
    color: Colors.primary,
  },
});

export default React.memo(QuickDatePicker);
