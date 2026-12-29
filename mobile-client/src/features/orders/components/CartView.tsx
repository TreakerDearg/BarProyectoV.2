// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — CartView (v4: Nocturne Obsidian & Liquid Amber)
// Vista completa del carrito: items, destino de entrega, propina y checkout.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Send, Clock } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

import { Colors, NocturneColors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing, Radius } from '../../../theme/spacing';
import { NButton } from '../../../components/shared/NButton';
import { CartItemRow } from '../../../components/shared/CartItemRow';
import { useCartStore } from '../../../stores/useCartStore';
import { useSessionStore } from '../../../stores/useSessionStore';
import { usePointsStore } from '../../../stores/usePointsStore';
import { createOrder } from '../../../api/orderApi';
import { getPublicProducts } from '../../../api/menuApi';
import { getErrorMessage } from '../../../api/client';
import { getProductPricingDisplay } from '../../../utils/pricing';
import { SERVICE_MODE_META } from '../../../utils/status';

import { OrderTipSelector } from './OrderTipSelector';
import { OrderReceiptSummary } from './OrderReceiptSummary';
import { TableFulfillmentGate } from './TableFulfillmentGate';
import { CartUpsellSection } from './CartUpsellSection';

import type { OrderPublicDTO, ProductPublicDTO } from '../../../types/api';

interface CartViewProps {
  onSubmitSuccess: (order: OrderPublicDTO) => void;
  onOpenScanner: () => void;
  onChangeDestination: () => void;
}

function fmtPrice(n: number) {
  return `$${n.toLocaleString('es-AR')}`;
}

export function CartView({
  onSubmitSuccess,
  onOpenScanner,
  onChangeDestination,
}: CartViewProps) {
  const {
    cart, addToCart, removeFromCart, setLineQty, clearCart,
    appliedCoupon,
    tipPercent, setTipPercent,
    getSubtotal, getPromoSavings, getDiscountAmount, getTipAmount, getTotalWithTipAndDiscount,
  } = useCartStore();

  const { tableId, sessionId, tableNumber, tableCode, serviceMode, setServiceMode } = useSessionStore();
  const [submitting, setSubmitting] = useState(false);
  const [upsellProducts, setUpsellProducts] = useState<ProductPublicDTO[]>([]);

  useEffect(() => {
    getPublicProducts()
      .then((all) =>
        setUpsellProducts(all.filter((p) => p.featured && p.available).slice(0, 4))
      )
      .catch(() => { });
  }, []);

  const subtotal = getSubtotal();
  const promoSavings = getPromoSavings();
  const discountAmount = getDiscountAmount();
  const tipAmount = getTipAmount();
  const total = getTotalWithTipAndDiscount();
  const hasMesa = Boolean(tableId && sessionId);
  const usingTable = hasMesa && serviceMode === 'table';
  const showGate = serviceMode === 'table' && !hasMesa;

  const destMeta = usingTable ? SERVICE_MODE_META.table : SERVICE_MODE_META.bar;
  const DestIcon = destMeta.icon;
  const destValue = usingTable
    ? `Mesa #${tableNumber}${tableCode ? ` · Código ${tableCode}` : ''}`
    : SERVICE_MODE_META.bar.label;

  const handleSubmit = async () => {
    if (serviceMode === 'table' && !hasMesa) {
      onOpenScanner();
      return;
    }
    setSubmitting(true);
    try {
      try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); } catch { }
      const order = await createOrder({
        table: usingTable ? (tableId ?? '') : '',
        sessionId: usingTable ? (sessionId ?? '') : '',
        items: cart.map((l) => ({
          product: l.productId,
          quantity: l.quantity,
          notes: l.notes || undefined,
        })),
        notes: tipPercent > 0 ? `Propina sugerida: ${tipPercent}% ($${tipAmount})` : '',
      });
      try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch { }
      const itemCount = cart.length;
      clearCart();
      usePointsStore.getState().addLocal(itemCount * 5, `Pedido enviado (${itemCount} items)`);
      onSubmitSuccess(order);
    } catch (err) {
      try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); } catch { }
      Alert.alert('Error al enviar comanda', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}
    >
      {/* Destino de la orden (Mesa vs Barra) */}
      <View style={styles.destinationCard}>
        <View style={[styles.destinationIcon, { backgroundColor: destMeta.bg }]}>
          <DestIcon size={18} color={destMeta.color} />
        </View>
        <View style={styles.destinationText}>
          <Text style={styles.destinationLabel}>Recibís tu comanda en</Text>
          <Text style={styles.destinationValue}>{destValue}</Text>
        </View>
        <TouchableOpacity
          onPress={onChangeDestination}
          style={styles.changeBtn}
          accessibilityLabel="Cambiar forma de entrega"
        >
          <Text style={styles.changeBtnText}>Cambiar</Text>
        </TouchableOpacity>
      </View>

      {/* Indicador de tiempo estimado de barra */}
      <View style={styles.estimateBadge}>
        <Clock size={16} color={Colors.info} />
        <Text style={styles.estimateBadgeText}>~12-15 min · Tiempo estimado de preparación</Text>
      </View>

      {/* Gate si eligió mesa pero aún no escaneó el QR */}
      {showGate && (
        <TableFulfillmentGate
          onOpenScanner={onOpenScanner}
          onSkipToBar={() => setServiceMode('bar')}
        />
      )}

      {/* Items del pedido */}
      <View style={styles.itemsWrap}>
        {cart.map((item) => (
          <CartItemRow
            key={item.productId}
            item={item}
            onIncrement={() => setLineQty(item.productId, item.quantity + 1)}
            onDecrement={() => setLineQty(item.productId, item.quantity - 1)}
            onRemove={() => removeFromCart(item.productId)}
          />
        ))}
      </View>

      {/* Sugerencias de la barra */}
      <CartUpsellSection
        products={upsellProducts}
        onAddToCart={(p) => {
          const pricing = getProductPricingDisplay(p);
          addToCart({
            productId: p.id,
            name: p.name,
            price: pricing.currentPrice,
            originalPrice: pricing.listPrice,
            promoType: pricing.promoType,
            promoLabel: pricing.badgeLabel ?? undefined,
            promoName: pricing.promoName,
            image: p.image,
            notes: '',
            quantity: 1,
          });
        }}
      />

      {/* Selector de propina háptico */}
      <OrderTipSelector
        tipPercent={tipPercent}
        onSelectTip={setTipPercent}
      />

      {/* Resumen estilo recibo */}
      <OrderReceiptSummary
        subtotal={subtotal}
        promoSavings={promoSavings}
        discountAmount={discountAmount}
        tipPercent={tipPercent}
        tipAmount={tipAmount}
        total={total}
        couponCode={appliedCoupon?.code}
      />

      {/* Botón de confirmación con brillo de ámbar líquido */}
      <View style={styles.submitWrap}>
        <NButton
          label={submitting ? 'Enviando comanda a barra...' : `Confirmar pedido · ${fmtPrice(total)}`}
          onPress={handleSubmit}
          loading={submitting}
          fullWidth
          size="lg"
          icon={<Send size={18} color="#240B00" />}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: Spacing.gutter,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },
  destinationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: NocturneColors.surfaceContainer,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: NocturneColors.borderSubtle,
    gap: 12,
  },
  destinationIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  destinationText: {
    flex: 1,
    gap: 2,
  },
  destinationLabel: {
    ...Typography.bodySm,
    color: NocturneColors.onSurfaceVariant,
  },
  destinationValue: {
    ...Typography.titleMd,
    color: NocturneColors.onSurface,
    fontWeight: '700',
  },
  changeBtn: {
    backgroundColor: NocturneColors.surfaceContainerLow,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: NocturneColors.borderSubtle,
  },
  changeBtnText: {
    ...Typography.labelSm,
    color: Colors.primary,
    fontWeight: '600',
  },
  estimateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: NocturneColors.infoMuted,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.smMd,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: NocturneColors.infoBorder,
  },
  estimateBadgeText: {
    ...Typography.bodyMd,
    color: Colors.info,
    fontWeight: '500',
  },
  itemsWrap: {
    gap: Spacing.sm,
  },
  submitWrap: {
    marginTop: Spacing.xs,
  },
});

export default React.memo(CartView);
