// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — FloatingCartBar (v4: Nocturne Obsidian & Liquid Amber)
// Barra flotante del carrito: Obsidian glass, badge ámbar, precio dorado y CTA.
// Visible solo cuando hay items en el pedido.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Animated,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ShoppingBag, ChevronRight } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

import { Colors, NocturneColors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { Spacing, Radius } from '../theme/spacing';
import { Elevation } from '../theme/elevation';
import { Gradients } from '../theme/gradients';
import { usePressScale } from '../hooks/usePressScale';
import { useCartStore } from '../stores/useCartStore';

interface FloatingCartBarProps {
  onPress: () => void;
}

export function FloatingCartBar({ onPress }: FloatingCartBarProps) {
  const totalItems = useCartStore((s) => s.getTotalItems());
  const totalPrice = useCartStore((s) => s.getTotalPrice());
  const press = usePressScale(0.97);

  if (totalItems === 0) return null;

  const handlePress = () => {
    try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); } catch { }
    onPress();
  };

  return (
    <Animated.View style={[styles.shell, press.animatedStyle]}>
      <TouchableOpacity
        style={styles.bar}
        onPress={handlePress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        activeOpacity={0.92}
        accessibilityRole="button"
        accessibilityLabel={`Ver pedido: ${totalItems} ${totalItems === 1 ? 'ítem' : 'ítems'}, total $${totalPrice.toLocaleString('es-AR')}`}
      >
        {/* Fondo Obsidian Glass */}
        <LinearGradient
          colors={['#18141D', '#0F0D13']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />

        {/* Lado izquierdo: Badge de ítems con acento Ember */}
        <View style={styles.badgeWrap}>
          <View style={styles.iconCircle}>
            <LinearGradient
              colors={Gradients.emberCTA.colors}
              start={Gradients.emberCTA.start}
              end={Gradients.emberCTA.end}
              style={StyleSheet.absoluteFill}
            />
            <ShoppingBag size={15} color={Colors.onPrimary} strokeWidth={2.4} />
          </View>
          <Text style={styles.itemsText}>
            {totalItems} {totalItems === 1 ? 'ítem' : 'ítems'}
          </Text>
        </View>

        {/* Centro: Total en tipografía dorada destacada */}
        <View style={styles.priceWrap}>
          <Text style={styles.priceText}>
            ${totalPrice.toLocaleString('es-AR')}
          </Text>
        </View>

        {/* Lado derecho: Botón cápsula Ver pedido */}
        <View style={styles.ctaPill}>
          <LinearGradient
            colors={Gradients.emberCTA.colors}
            start={Gradients.emberCTA.start}
            end={Gradients.emberCTA.end}
            style={StyleSheet.absoluteFill}
          />
          <Text style={styles.ctaText}>Ver pedido</Text>
          <ChevronRight size={15} color={Colors.onPrimary} strokeWidth={2.6} />
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  shell: {
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 122, 61, 0.45)',
    backgroundColor: '#0F0D13',
    shadowColor: '#FF7A3D',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 8,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Radius.full,
    overflow: 'hidden',
    paddingLeft: Spacing.smMd,
    paddingRight: Spacing.xs,
    paddingVertical: 7,
    minHeight: 52,
  },
  badgeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemsText: {
    ...Typography.labelMd,
    color: Colors.onSurface,
    fontWeight: '600',
  },
  priceWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xs,
  },
  priceText: {
    ...Typography.priceLg,
    color: NocturneColors.vipGold,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  ctaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: Radius.full,
    overflow: 'hidden',
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  ctaText: {
    ...Typography.labelMd,
    color: Colors.onPrimary,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
