// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — OrderReceiptSummary (v4: Nocturne Obsidian & Liquid Amber)
// Resumen de comanda estilo ticket de barra con tipografía Fraunces de autor.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { TicketPercent } from 'lucide-react-native';

import { Colors, NocturneColors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing, Radius } from '../../../theme/spacing';

interface OrderReceiptSummaryProps {
  subtotal:       number;
  promoSavings?:  number;
  discountAmount: number;
  tipPercent:     number;
  tipAmount:      number;
  total:          number;
  couponCode?:    string;
}

function fmtPrice(n: number) {
  return `$${n.toLocaleString('es-AR')}`;
}

export function OrderReceiptSummary({
  subtotal,
  promoSavings = 0,
  discountAmount,
  tipPercent,
  tipAmount,
  total,
  couponCode,
}: OrderReceiptSummaryProps) {
  return (
    <View style={styles.card}>
      {/* Subtotal */}
      <View style={styles.row}>
        <Text style={styles.label}>Subtotal</Text>
        <Text style={styles.value}>{fmtPrice(subtotal + promoSavings)}</Text>
      </View>

      {/* Descuento por promociones */}
      {promoSavings > 0 && (
        <View style={styles.row}>
          <View style={styles.couponBadge}>
            <TicketPercent size={13} color={Colors.success} />
            <Text style={styles.couponCode}>PROMOCIONES</Text>
          </View>
          <Text style={styles.discountValue}>- {fmtPrice(promoSavings)}</Text>
        </View>
      )}

      {/* Cupón aplicado */}
      {discountAmount > 0 && (
        <View style={styles.row}>
          <View style={styles.couponBadge}>
            <TicketPercent size={13} color={Colors.success} />
            <Text style={styles.couponCode}>{couponCode ?? 'PROMO'}</Text>
          </View>
          <Text style={styles.discountValue}>- {fmtPrice(discountAmount)}</Text>
        </View>
      )}

      {/* Propina */}
      {tipPercent > 0 && (
        <View style={styles.row}>
          <Text style={styles.label}>Propina ({tipPercent}%)</Text>
          <Text style={styles.value}>{fmtPrice(tipAmount)}</Text>
        </View>
      )}

      {/* Separador de comanda */}
      <View style={styles.divider} />

      {/* Total con Fraunces Display */}
      <View style={[styles.row, styles.totalRow]}>
        <View>
          <Text style={styles.totalTitle}>Total</Text>
          <Text style={styles.taxesIncluded}>IVA y servicio incluidos</Text>
        </View>
        <Text style={styles.totalPrice}>{fmtPrice(total)}</Text>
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
  row: {
    flexDirection:  'row',
    justifyContent: 'space-between',
    alignItems:     'center',
  },
  label: {
    ...Typography.bodyMd,
    color: NocturneColors.onSurfaceVariant,
  },
  value: {
    ...Typography.bodyMd,
    color:      NocturneColors.onSurface,
    fontWeight: '500',
  },
  couponBadge: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               5,
    backgroundColor:   NocturneColors.successMuted,
    paddingHorizontal: 8,
    paddingVertical:   3,
    borderRadius:      Radius.sm,
  },
  couponCode: {
    ...Typography.labelSm,
    color:      Colors.success,
    fontWeight: '700',
  },
  discountValue: {
    ...Typography.bodyMd,
    color:      Colors.success,
    fontWeight: '600',
  },
  divider: {
    height:          1,
    backgroundColor: NocturneColors.outlineVariant,
    marginVertical:  4,
    opacity:         0.5,
  },
  totalRow: {
    paddingTop: 4,
  },
  totalTitle: {
    ...Typography.titleMd,
    color:      NocturneColors.onSurface,
    fontWeight: '700',
  },
  taxesIncluded: {
    ...Typography.bodySm,
    color:    NocturneColors.outline,
    fontSize: 10,
  },
  totalPrice: {
    ...Typography.priceLg,
    color:    Colors.primary,
    fontSize: 26,
  },
});

export default React.memo(OrderReceiptSummary);
