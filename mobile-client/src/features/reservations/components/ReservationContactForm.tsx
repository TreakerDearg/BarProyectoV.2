// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — ReservationContactForm (v4: Nocturne Obsidian & Liquid Amber)
// Formulario de datos personales y preferencias dietarias para la reserva.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { User, Phone, Mail, StickyNote } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

import { Colors, NocturneColors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing, Radius } from '../../../theme/spacing';
import { NInput } from '../../../components/shared/NInput';
import { NButton } from '../../../components/shared/NButton';

const DIETARY_OPTIONS = [
  'Vegetariano',
  'Vegano',
  'Sin gluten',
  'Sin TACC',
  'Sin frutos secos',
  'Sin lácteos',
] as const;

interface ReservationContactFormProps {
  name:                string;
  onNameChange:        (val: string) => void;
  phone:               string;
  onPhoneChange:       (val: string) => void;
  email:               string;
  onEmailChange:       (val: string) => void;
  notes:               string;
  onNotesChange:       (val: string) => void;
  dietaryRestrictions:string[];
  onToggleDietary:     (opt: string) => void;
  onSubmit:            () => void;
  submitting:          boolean;
  canSubmit:           boolean;
}

export function ReservationContactForm({
  name,
  onNameChange,
  phone,
  onPhoneChange,
  email,
  onEmailChange,
  notes,
  onNotesChange,
  dietaryRestrictions,
  onToggleDietary,
  onSubmit,
  submitting,
  canSubmit,
}: ReservationContactFormProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Tus datos de contacto</Text>

      <NInput
        label="Nombre y Apellido"
        placeholder="Ej: Sofía Morales"
        value={name}
        onChangeText={onNameChange}
      />

      <NInput
        label="Teléfono de contacto"
        placeholder="Ej: +54 9 11 1234-5678"
        value={phone}
        onChangeText={onPhoneChange}
        keyboardType="phone-pad"
      />

      <NInput
        label="Email (opcional)"
        placeholder="sofia@ejemplo.com"
        value={email}
        onChangeText={onEmailChange}
        keyboardType="email-address"
        autoCapitalize="none"
      />

      {/* Restricciones dietarias */}
      <View style={styles.dietaryWrap}>
        <Text style={styles.dietaryLabel}>Preferencias o restricciones dietarias</Text>
        <View style={styles.chipsWrap}>
          {DIETARY_OPTIONS.map((opt) => {
            const isSelected = dietaryRestrictions.includes(opt);
            return (
              <TouchableOpacity
                key={opt}
                style={[styles.dietChip, isSelected && styles.dietChipActive]}
                onPress={() => {
                  try { Haptics.selectionAsync(); } catch {}
                  onToggleDietary(opt);
                }}
                activeOpacity={0.75}
              >
                <Text style={[styles.dietText, isSelected && styles.dietTextActive]}>
                  {opt}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <NInput
        label="Notas especiales (opcional)"
        placeholder="Cumpleaños, aniversario, preferencia de mesa..."
        value={notes}
        onChangeText={onNotesChange}
        multiline
        numberOfLines={2}
      />

      <View style={styles.submitWrap}>
        <NButton
          label={submitting ? 'Confirmando tu mesa...' : 'Confirmar Reserva'}
          onPress={onSubmit}
          loading={submitting}
          disabled={!canSubmit || submitting}
          variant="primary"
          size="lg"
          fullWidth
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.md,
  },
  sectionTitle: {
    ...Typography.titleMd,
    color:      NocturneColors.onSurface,
    fontWeight: '700',
  },
  dietaryWrap: {
    gap: Spacing.xs,
  },
  dietaryLabel: {
    ...Typography.labelMd,
    color:         NocturneColors.onSurfaceVariant,
    letterSpacing: 0.2,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap:      'wrap',
    gap:           8,
  },
  dietChip: {
    paddingHorizontal: 12,
    paddingVertical:   7,
    borderRadius:      Radius.full,
    backgroundColor:   NocturneColors.surfaceContainerLow,
    borderWidth:       1,
    borderColor:       NocturneColors.borderSubtle,
  },
  dietChipActive: {
    backgroundColor: NocturneColors.emberMuted,
    borderColor:     Colors.primary,
  },
  dietText: {
    ...Typography.labelSm,
    color:         NocturneColors.onSurfaceVariant,
    textTransform: 'none',
  },
  dietTextActive: {
    color:      Colors.primary,
    fontWeight: '700',
  },
  submitWrap: {
    marginTop: Spacing.xs,
  },
});

export default React.memo(ReservationContactForm);
