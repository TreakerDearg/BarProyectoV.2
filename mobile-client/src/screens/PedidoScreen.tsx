// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — PedidoScreen (v4: Nocturne Obsidian & Liquid Amber)
// Orquestador modular de estados:
//   "empty"    → sin items en carrito → empty state estilizado con CTA a Carta
//   "cart"     → CartView desacoplada con propina, comanda y gate de mesa
//   "tracking" → OrderLiveTracker en tiempo real con Socket.IO
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ShoppingBag } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

import { Colors, NocturneColors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { Spacing, Radius } from '../theme/spacing';
import { useCartStore } from '../stores/useCartStore';
import { getPublicProducts } from '../api/menuApi';
import { getProductPricingDisplay } from '../utils/pricing';

import { NEmptyState } from '../components/shared/NEmptyState';
import { NToast } from '../components/shared/NToast';
import { FulfillmentSheet } from '../components/shared/FulfillmentSheet';
import { QRScannerScreen } from './QRScannerScreen';

import { CartView } from '../features/orders/components/CartView';
import { OrderLiveTracker } from '../features/orders/components/OrderLiveTracker';

import type { OrderPublicDTO } from '../types/api';
import type { RootTabParamList } from '../navigation/types';

type PedidoNav = BottomTabNavigationProp<RootTabParamList, 'Pedidos'>;
type ScreenState = 'empty' | 'cart' | 'tracking';

export default function PedidoScreen() {
  const tabBarHeight = useBottomTabBarHeight();
  const navigation = useNavigation<PedidoNav>();

  const cart = useCartStore((s) => s.cart);
  const [screenState, setScreenState] = useState<ScreenState>('empty');
  const [activeOrder, setActiveOrder] = useState<OrderPublicDTO | null>(null);
  const [showQR, setShowQR] = useState(false);
  const [showFulfillment, setShowFulfillment] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const contentOpacity = useRef(new Animated.Value(1)).current;

  const handleStateChange = useCallback((newState: ScreenState) => {
    Animated.timing(contentOpacity, {
      toValue: 0,
      duration: 120,
      useNativeDriver: true,
    }).start(() => {
      setScreenState(newState);
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }).start();
    });
  }, [contentOpacity]);

  // Sincronizar estado con el carrito
  useEffect(() => {
    if (screenState === 'tracking') return;
    handleStateChange(cart.length > 0 ? 'cart' : 'empty');
  }, [cart.length]);

  const handleOrderSuccess = useCallback((order: OrderPublicDTO) => {
    setActiveOrder(order);
    handleStateChange('tracking');
  }, [handleStateChange]);

  const handleReorder = useCallback(async (order: OrderPublicDTO) => {
    try {
      const products = await getPublicProducts();
      const byId = new Map(products.map((p) => [p.id, p]));
      const { addToCart } = useCartStore.getState();

      const added = order.items?.reduce((n, it) => {
        const pid = typeof it.product === 'string' ? it.product : it.product?.id;
        const prod = pid ? byId.get(pid) : undefined;
        if (!prod || !prod.available) return n;
        const pricing = getProductPricingDisplay(prod);
        addToCart({
          productId: prod.id,
          name: prod.name,
          price: pricing.currentPrice,
          originalPrice: pricing.listPrice,
          promoType: pricing.promoType,
          promoLabel: pricing.badgeLabel ?? undefined,
          promoName: pricing.promoName,
          image: prod.image,
          notes: it.notes ?? '',
          quantity: it.quantity,
        });
        return n + 1;
      }, 0) ?? 0;

      if (added === 0) {
        setToastMsg('Los productos de este pedido no están disponibles en este momento.');
        return;
      }

      try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch { }
      setActiveOrder(null);
      handleStateChange('cart');
    } catch {
      setToastMsg('No pudimos repetir el pedido. Probá de nuevo.');
    }
  }, [handleStateChange]);

  const handleGoToCarta = useCallback(() => {
    navigation.navigate('Carta');
  }, [navigation]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header Bar */}
      <View style={styles.headerBar}>
        <Text style={styles.screenTitle}>
          {screenState === 'tracking' ? 'Seguimiento de Comanda' : 'Mi Pedido'}
        </Text>
        {screenState === 'tracking' && activeOrder && (
          <View style={styles.orderNumBadge}>
            <Text style={styles.orderNumText}>
              #{activeOrder.id.slice(-4).toUpperCase()}
            </Text>
          </View>
        )}
      </View>

      {/* Contenido Modular con Fade Transicional */}
      <Animated.View style={[styles.content, { opacity: contentOpacity }]}>
        {screenState === 'empty' && (
          <View style={styles.emptyContainer}>
            <NEmptyState
              icon={<ShoppingBag size={34} color={Colors.primary} />}
              title="Tu comanda está vacía"
              subtitle="Explorá la carta y sumá los mejores cócteles de autor a tu pedido."
              action={{ label: 'Explorar la carta', onPress: handleGoToCarta }}
            />
          </View>
        )}

        {screenState === 'cart' && (
          <CartView
            onSubmitSuccess={handleOrderSuccess}
            onOpenScanner={() => setShowQR(true)}
            onChangeDestination={() => setShowFulfillment(true)}
          />
        )}

        {screenState === 'tracking' && activeOrder && (
          <OrderLiveTracker
            order={activeOrder}
            onReorder={handleReorder}
          />
        )}
      </Animated.View>

      {/* Modal QR Scanner */}
      <Modal
        visible={showQR}
        animationType="slide"
        onRequestClose={() => setShowQR(false)}
      >
        <QRScannerScreen
          onClose={() => setShowQR(false)}
          onSuccess={() => {
            setShowQR(false);
            setToastMsg('Mesa conectada con éxito. Ya podés ordenar a tu mesa.');
          }}
        />
      </Modal>

      {/* FulfillmentSheet para cambiar destino */}
      <FulfillmentSheet
        visible={showFulfillment}
        onClose={() => setShowFulfillment(false)}
        onOpenScanner={() => setShowQR(true)}
      />

      {/* Feedback Toast */}
      <NToast
        visible={Boolean(toastMsg)}
        message={toastMsg ?? ''}
        variant="info"
        onHide={() => setToastMsg(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: NocturneColors.background,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.gutter,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.smMd,
    borderBottomWidth: 1,
    borderBottomColor: NocturneColors.borderSubtle,
  },
  screenTitle: {
    ...Typography.headlineLg,
    color: NocturneColors.onSurface,
  },
  orderNumBadge: {
    backgroundColor: NocturneColors.emberMuted,
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: Colors.emberBorder,
  },
  orderNumText: {
    ...Typography.labelMd,
    color: Colors.primary,
    fontWeight: '700',
  },
  content: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.gutter,
  },
});
