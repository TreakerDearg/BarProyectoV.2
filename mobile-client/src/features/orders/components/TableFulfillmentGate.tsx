// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — TableFulfillmentGate (v4: Nocturne Obsidian & Liquid Amber)
// Componente de vinculación de mesa rápida o cambio a retiro en barra.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { QrCode } from 'lucide-react-native';

import { Colors, NocturneColors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing, Radius } from '../../../theme/spacing';
import { NButton } from '../../../components/shared/NButton';

interface TableFulfillmentGateProps {
  onOpenScanner: () => void;
  onSkipToBar:   () => void;
}

export function TableFulfillmentGate({ onOpenScanner, onSkipToBar }: TableFulfillmentGateProps) {
  return (
    <View style={styles.gateCard}>
      <View style={styles.iconCircle}>
        <QrCode size={26} color={Colors.primary} />
      </View>
      <View style={styles.textWrap}>
        <Text style={styles.title}>Conectá tu mesa</Text>
        <Text style={styles.subtitle}>
          Escaneá el código QR de tu mesa para que el bartender y mozo sepan adónde acercar tu comanda.
        </Text>
      </View>
      <View style={styles.actions}>
        <NButton
          label="Escanear QR de mesa"
          onPress={onOpenScanner}
          variant="primary"
          size="sm"
          fullWidth
          icon={<QrCode size={16} color={Colors.onPrimary} />}
        />
        <NButton
          label="Prefiero retiro en barra"
          onPress={onSkipToBar}
          variant="text"
          size="sm"
          fullWidth
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  gateCard: {
    backgroundColor: NocturneColors.surfaceContainerHigh,
    borderRadius:    Radius.xl,
    padding:         Spacing.md,
    borderWidth:     1,
    borderColor:     Colors.cardBorderActive,
    gap:             Spacing.sm,
    marginVertical:  Spacing.xs,
  },
  iconCircle: {
    width:           44,
    height:          44,
    borderRadius:    22,
    backgroundColor: NocturneColors.emberMuted,
    justifyContent:  'center',
    alignItems:      'center',
    alignSelf:       'center',
  },
  textWrap: {
    alignItems: 'center',
    gap:        4,
  },
  title: {
    ...Typography.titleMd,
    color:      NocturneColors.onSurface,
    fontWeight: '700',
    textAlign:  'center',
  },
  subtitle: {
    ...Typography.bodySm,
    color:     NocturneColors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 18,
  },
  actions: {
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
});

export default React.memo(TableFulfillmentGate);
