// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — NebulaBubbleTabBar
// TabBar flexible con animación estilo burbuja (Reanimated) y botón central
// de Ruleta Nebula accesible desde cualquier pantalla.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
  interpolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import {
  Home,
  UtensilsCrossed,
  ShoppingBag,
  CalendarDays,
  UserCircle,
  Sparkles,
} from 'lucide-react-native';

import { Colors, NocturneColors } from '../theme/colors';
import { Radius } from '../theme/spacing';
import { useCartStore } from '../stores/useCartStore';

interface NebulaBubbleTabBarProps extends BottomTabBarProps {
  onOpenRoulette: () => void;
}

const TAB_ICONS: Record<string, typeof Home> = {
  Inicio:   Home,
  Carta:    UtensilsCrossed,
  Pedidos:  ShoppingBag,
  Reservas: CalendarDays,
  Cuenta:   UserCircle,
};

interface BubbleTabItemProps {
  routeName: string;
  label:     string;
  isFocused: boolean;
  badgeCount: number;
  onPress:   () => void;
  onLongPress: () => void;
}

function BubbleTabItem({
  routeName,
  label,
  isFocused,
  badgeCount,
  onPress,
  onLongPress,
}: BubbleTabItemProps) {
  const IconComponent = TAB_ICONS[routeName] ?? Home;

  const progress  = useSharedValue(isFocused ? 1 : 0);
  const iconScale = useSharedValue(1);

  useEffect(() => {
    progress.value = withSpring(isFocused ? 1 : 0, {
      damping:   14,
      stiffness: 190,
      mass:      0.85,
    });

    if (isFocused) {
      iconScale.value = withSequence(
        withSpring(1.22, { damping: 10, stiffness: 260 }),
        withSpring(1.04, { damping: 14, stiffness: 200 }),
      );
    } else {
      iconScale.value = withTiming(1, { duration: 160 });
    }
  }, [isFocused]);

  const bubbleBgStyle = useAnimatedStyle(() => ({
    opacity:   progress.value,
    transform: [{ scale: interpolate(progress.value, [0, 1], [0.72, 1]) }],
  }));

  const iconAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: iconScale.value }],
  }));

  return (
    <TouchableOpacity
      onPress={() => {
        try { Haptics.selectionAsync(); } catch {}
        onPress();
      }}
      onLongPress={onLongPress}
      activeOpacity={0.85}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      accessibilityLabel={label}
      style={[styles.tabTouch, isFocused && styles.tabTouchFocused]}
    >
      {/* Burbuja animada detrás del item activo */}
      <Animated.View
        style={[styles.bubbleBg, bubbleBgStyle]}
        pointerEvents="none"
      />

      <Animated.View style={[styles.iconWrapper, iconAnimStyle]}>
        <IconComponent
          size={20}
          color={isFocused ? Colors.primary : NocturneColors.onSurfaceVariant}
          strokeWidth={isFocused ? 2.3 : 1.8}
        />
        {badgeCount > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {badgeCount > 9 ? '9+' : badgeCount}
            </Text>
          </View>
        )}
      </Animated.View>

      {isFocused && (
        <Text style={styles.activeLabel} numberOfLines={1}>
          {label}
        </Text>
      )}
    </TouchableOpacity>
  );
}

export function NebulaBubbleTabBar({
  state,
  descriptors,
  navigation,
  onOpenRoulette,
}: NebulaBubbleTabBarProps) {
  const insets    = useSafeAreaInsets();
  const cartCount = useCartStore((s) => s.cart.length);

  const rouletteScale = useSharedValue(1);
  const rouletteAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: rouletteScale.value }],
  }));

  const handleRoulettePress = () => {
    try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); } catch {}
    rouletteScale.value = withSequence(
      withSpring(1.18, { damping: 10, stiffness: 260 }),
      withSpring(1.0,  { damping: 14, stiffness: 200 }),
    );
    onOpenRoulette();
  };

  // Insertamos el botón de Ruleta justo en medio (después de los 2 primeros tabs: Inicio, Carta)
  const leftRoutes  = state.routes.slice(0, 2);
  const rightRoutes = state.routes.slice(2);

  const renderRoute = (route: (typeof state.routes)[number], index: number) => {
    const { options } = descriptors[route.key];
    const label =
      typeof options.tabBarLabel === 'string'
        ? options.tabBarLabel
        : options.title ?? route.name;

    const isFocused = state.index === index;

    const onPress = () => {
      const event = navigation.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });

      if (!isFocused && !event.defaultPrevented) {
        navigation.navigate(route.name, route.params);
      }
    };

    const onLongPress = () => {
      navigation.emit({
        type: 'tabLongPress',
        target: route.key,
      });
    };

    return (
      <BubbleTabItem
        key={route.key}
        routeName={route.name}
        label={label}
        isFocused={isFocused}
        badgeCount={route.name === 'Pedidos' ? cartCount : 0}
        onPress={onPress}
        onLongPress={onLongPress}
      />
    );
  };

  const bottomPad = Platform.OS === 'android' ? 10 : Math.max(insets.bottom, 10);

  return (
    <View style={[styles.container, { paddingBottom: bottomPad }]}>
      <View style={styles.barRow}>
        {leftRoutes.map((route, i) => renderRoute(route, i))}

        {/* Botón central protagonista: Ruleta Nebula */}
        <Animated.View style={[styles.rouletteWrap, rouletteAnimStyle]}>
          <TouchableOpacity
            onPress={handleRoulettePress}
            activeOpacity={0.88}
            accessibilityRole="button"
            accessibilityLabel="Abrir Ruleta Nebula"
            style={styles.rouletteBtn}
          >
            <LinearGradient
              colors={['#FF8C52', '#D95620']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <Sparkles size={20} color="#FFF5EA" strokeWidth={2.2} />
          </TouchableOpacity>
        </Animated.View>

        {rightRoutes.map((route, i) => renderRoute(route, i + leftRoutes.length))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: NocturneColors.surfaceContainerLowest,
    borderTopWidth:  1,
    borderTopColor:  NocturneColors.borderSubtle,
    paddingTop:      8,
    paddingHorizontal: 10,
    elevation:       20,
    shadowColor:     '#000000',
    shadowOffset:    { width: 0, height: -4 },
    shadowOpacity:   0.5,
    shadowRadius:    12,
  },
  barRow: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    gap:            4,
  },
  tabTouch: {
    flex:              1,
    height:            44,
    flexDirection:     'row',
    alignItems:        'center',
    justifyContent:    'center',
    borderRadius:      Radius.full,
    position:          'relative',
    paddingHorizontal: 6,
  },
  tabTouchFocused: {
    flex:              1.65,
    paddingHorizontal: 12,
    gap:               6,
  },
  bubbleBg: {
    ...StyleSheet.absoluteFill,
    borderRadius:    Radius.full,
    backgroundColor: 'rgba(255, 122, 61, 0.16)',
    borderWidth:     1,
    borderColor:     'rgba(255, 122, 61, 0.45)',
  },
  iconWrapper: {
    position:       'relative',
    alignItems:     'center',
    justifyContent: 'center',
  },
  activeLabel: {
    fontSize:   12,
    fontWeight: '700',
    color:      Colors.primary,
  },
  badge: {
    position:          'absolute',
    top:               -5,
    right:             -8,
    minWidth:          16,
    height:            16,
    paddingHorizontal: 3,
    borderRadius:      8,
    backgroundColor:   Colors.primary,
    alignItems:        'center',
    justifyContent:    'center',
    borderWidth:       1.5,
    borderColor:       NocturneColors.surfaceContainerLowest,
  },
  badgeText: {
    fontSize:   9,
    fontWeight: '800',
    color:      Colors.onPrimary,
  },
  rouletteWrap: {
    marginHorizontal: 4,
    shadowColor:      '#FF7A3D',
    shadowOffset:     { width: 0, height: 3 },
    shadowOpacity:    0.45,
    shadowRadius:     10,
    elevation:        8,
  },
  rouletteBtn: {
    width:          44,
    height:         44,
    borderRadius:   22,
    overflow:       'hidden',
    alignItems:     'center',
    justifyContent: 'center',
    borderWidth:    1.5,
    borderColor:    NocturneColors.vipGold,
  },
});

export default NebulaBubbleTabBar;
