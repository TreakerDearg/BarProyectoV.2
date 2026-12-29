// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — HomeScreen (redesign v4)
// Layout: ImmersiveHero → HeroCarousel (promos) → QuickAccessTiles →
//         PedidoActivoBanner / MesaCard → "De la barra esta noche" →
//         "Clásicos de la casa" → RuletaCTA ampliado.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Modal,
  RefreshControl,
  Animated,
  Alert,
} from 'react-native';
import { useSharedValue as useRSharedValue } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Sparkles, ChevronDown, ChevronRight, AlertTriangle,
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import * as Haptics from 'expo-haptics';

import { Colors, NocturneColors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { Spacing, Radius } from '../theme/spacing';
import { Elevation } from '../theme/elevation';
import { Gradients } from '../theme/gradients';
import { Motion, Easings } from '../theme/motion';
import { usePressScale } from '../hooks/usePressScale';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { useReducedMotion } from '../hooks/useReducedMotion';

import { useAuthStore } from '../stores/useAuthStore';
import { useSessionStore } from '../stores/useSessionStore';
import { useCartStore } from '../stores/useCartStore';

import { getPublicProducts } from '../api/menuApi';
import { getPublicPromotions } from '../api/promoApi';
import { getMyOrderHistory } from '../api/authApi';
import { getTableDetails } from '../api/tableApi';
import { getPublicRouletteDrinks } from '../api/rouletteApi';
import { socketService } from '../socket/socketService';
import { getProductPricingDisplay } from '../utils/pricing';

import { MesaCard } from '../components/shared/MesaCard';
import { PedidoActivoBanner } from '../components/shared/PedidoActivoBanner';
import { SommelierCard } from '../components/shared/SommelierCard';
import { NSkeleton } from '../components/shared/NSkeleton';
import { NButton } from '../components/shared/NButton';
import { NToast } from '../components/shared/NToast';
import { FulfillmentSheet } from '../components/shared/FulfillmentSheet';
import { ImmersiveHero } from '../components/shared/ImmersiveHero';
import { HeroCarousel } from '../components/HeroCarousel';
import { QuickAccessTiles } from '../components/QuickAccessTiles';
import { ProductGridCard } from '../components/shared/ProductGridCard';
import { RouletteScreen } from './RouletteScreen';
import { QRScannerScreen } from './QRScannerScreen';
import { ProductCustomizerSheet } from '../components/ProductCustomizerSheet';
import { MobileWheel } from '../components/roulette/MobileWheel';
import { SERVICE_MODE_META } from '../utils/status';

import type {
  ProductPublicDTO,
  PromotionPublicDTO,
  OrderPublicDTO,
  TablePublicDTO,
  RouletteDrinkDTO,
} from '../types/api';
import type { RootTabParamList } from '../navigation/types';

type HomeNav = BottomTabNavigationProp<RootTabParamList, 'Inicio'>;

// Touchable con soporte de estilo animado (press scale sin reescribir el JSX)
const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

// ── Greeting helper ───────────────────────────────────────────────────────────
function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Buenos días';
  if (hour < 20) return 'Buenas tardes';
  return 'Buenas noches';
}

// ── Promo helpers (beneficio + vigencia para el HeroCarousel) ────────────────
function promoBenefit(p: PromotionPublicDTO): string | undefined {
  switch (p.type) {
    case 'PERCENT': return `-${p.value}% OFF`;
    case 'FLAT': return `-$${p.value.toLocaleString('es-AR')} OFF`;
    case '2X1': return '2x1';
    default: return undefined;
  }
}

function promoValidUntil(p: PromotionPublicDTO): string | undefined {
  const end = p.schedule?.endDate;
  if (!end) return undefined;
  const d = new Date(end);
  if (isNaN(d.getTime())) return undefined;
  return `Vigente hasta ${d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })}`;
}

// ── HomeScreen ────────────────────────────────────────────────────────────────
export default function HomeScreen() {
  const navigation = useNavigation<HomeNav>();
  const tabBarHeight = useBottomTabBarHeight();
  const { width, productColumns, pageGutter } = useResponsiveLayout();
  const reduceMotion = useReducedMotion();
  const sommelierCardWidth = Math.min(width - pageGutter * 2, width * 0.8);

  const user = useAuthStore((s) => s.user);
  const { tableId, tableNumber, serviceMode } = useSessionStore();
  const cartCount = useCartStore((s) => s.cart.length);

  // ── Data state ────────────────────────────────────────────────
  const [featuredProducts, setFeaturedProducts] = useState<ProductPublicDTO[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [promos, setPromos] = useState<PromotionPublicDTO[]>([]);
  const [activeOrder, setActiveOrder] = useState<OrderPublicDTO | null>(null);
  const [tableInfo, setTableInfo] = useState<TablePublicDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showRoulette, setShowRoulette] = useState(false);
  const [showFulfillment, setShowFulfillment] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [homeToast, setHomeToast] = useState<string | null>(null);
  const [customizerProduct, setCustomizerProduct] = useState<ProductPublicDTO | null>(null);
  const [idleWheelDrinks, setIdleWheelDrinks] = useState<RouletteDrinkDTO[]>([]);

  // Spin estático para la rueda idle del CTA (SharedValue para MobileWheel v4)
  const idleSpin = useRSharedValue(0);
  const ruletaPress = usePressScale(0.98);

  // ── Idle wheel drinks ─────────────────────────────────────────
  useEffect(() => {
    getPublicRouletteDrinks()
      .then((drinks) => setIdleWheelDrinks(drinks))
      .catch(() => { });
  }, []);

  // ── Stagger animations ────────────────────────────────────────
  const anim = useRef({
    header: new Animated.Value(0),
    greeting: { o: new Animated.Value(0), y: new Animated.Value(16) },
    mesa: { o: new Animated.Value(0), y: new Animated.Value(16) },
    promo: { o: new Animated.Value(0), y: new Animated.Value(16) },
    quick: { o: new Animated.Value(0), s: new Animated.Value(0.95) },
    sommelier: Array.from({ length: 4 }, () => ({ o: new Animated.Value(0), y: new Animated.Value(16) })),
  }).current;

  const runStaggerAnimation = () => {
    if (reduceMotion) {
      anim.header.setValue(1);
      [anim.greeting, anim.mesa, anim.promo].forEach(({ o, y }) => { o.setValue(1); y.setValue(0); });
      anim.quick.o.setValue(1);
      anim.quick.s.setValue(1);
      anim.sommelier.forEach(({ o, y }) => { o.setValue(1); y.setValue(0); });
      return;
    }
    const dur = Motion.base;
    const ease = Easings.decelerate;
    Animated.parallel([
      // header
      Animated.timing(anim.header, { toValue: 1, duration: dur, easing: ease, useNativeDriver: true }),
      // hero / greeting (100ms delay)
      Animated.sequence([
        Animated.delay(100),
        Animated.parallel([
          Animated.timing(anim.greeting.o, { toValue: 1, duration: dur, easing: ease, useNativeDriver: true }),
          Animated.timing(anim.greeting.y, { toValue: 0, duration: dur, easing: ease, useNativeDriver: true }),
        ]),
      ]),
      // promo carousel (200ms)
      Animated.sequence([
        Animated.delay(200),
        Animated.parallel([
          Animated.timing(anim.promo.o, { toValue: 1, duration: dur, easing: ease, useNativeDriver: true }),
          Animated.timing(anim.promo.y, { toValue: 0, duration: dur, easing: ease, useNativeDriver: true }),
        ]),
      ]),
      // quick tiles (300ms)
      Animated.sequence([
        Animated.delay(300),
        Animated.parallel([
          Animated.timing(anim.quick.o, { toValue: 1, duration: dur, easing: ease, useNativeDriver: true }),
          Animated.timing(anim.quick.s, { toValue: 1, duration: dur, easing: ease, useNativeDriver: true }),
        ]),
      ]),
      // mesa / pedido (400ms)
      Animated.sequence([
        Animated.delay(400),
        Animated.parallel([
          Animated.timing(anim.mesa.o, { toValue: 1, duration: dur, easing: ease, useNativeDriver: true }),
          Animated.timing(anim.mesa.y, { toValue: 0, duration: dur, easing: ease, useNativeDriver: true }),
        ]),
      ]),
      // sommelier cards (500ms + i*80ms)
      ...anim.sommelier.map((s, i) =>
        Animated.sequence([
          Animated.delay(500 + i * 80),
          Animated.parallel([
            Animated.timing(s.o, { toValue: 1, duration: dur, easing: ease, useNativeDriver: true }),
            Animated.timing(s.y, { toValue: 0, duration: dur, easing: ease, useNativeDriver: true }),
          ]),
        ])
      ),
    ]).start();
  };

  // ── Pulsing dot ───────────────────────────────────────────────
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseLoopRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (tableNumber != null && !reduceMotion) {
      pulseLoopRef.current = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.5, duration: 800, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        ])
      );
      pulseLoopRef.current.start();
    } else {
      pulseLoopRef.current?.stop();
      pulseAnim.setValue(1);
    }
    return () => { pulseLoopRef.current?.stop(); };
  }, [tableNumber, reduceMotion]);

  // ── Fetch all data ────────────────────────────────────────────
  const fetchData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setLoadError(false);

    try {
      const [products, promotions] = await Promise.all([
        getPublicProducts().catch(() => []),
        getPublicPromotions().catch(() => []),
      ]);

      useCartStore.getState().syncCartWithCatalog(products);
      setFeaturedProducts(
        products.filter((p) => p.featured && p.available).slice(0, 4)
      );

      const catSet = new Set<string>();
      products.forEach((p) => { if (p.category) catSet.add(p.category); });
      setCategories([
        { id: 'all', name: 'Todos' },
        ...Array.from(catSet).map((c) => ({
          id: c,
          name: c.charAt(0).toUpperCase() + c.slice(1),
        })).slice(0, 5),
      ]);

      const activePromos = promotions.filter((p) => p.active);
      if (activePromos.length > 0) {
        setPromos(activePromos.slice(0, 3));
      } else {
        // Promociones y eventos destacados del Lounge Nebula
        setPromos([
          {
            id: 'promo-happy-hour',
            name: 'Happy Hour Nocturno',
            description: '2x1 en cócteles clásicos seleccionados de 19:00 a 21:00 hs.',
            type: '2X1',
            value: 50,
            active: true,
          } as any,
          {
            id: 'promo-sommelier',
            name: 'Selección del Sommelier',
            description: 'Maridajes exclusivos y etiquetas de autor con 20% OFF.',
            type: 'PERCENT',
            value: 20,
            active: true,
          } as any,
        ]);
      }

      if (user) {
        try {
          const history = await getMyOrderHistory(3);
          const active = (history as any[]).find(
            (o) => o.status === 'pending' || o.status === 'in-progress'
          );
          if (active) setActiveOrder(active as OrderPublicDTO);
        } catch { }
      }

      if (tableId) {
        try {
          const tbl = await getTableDetails(tableId);
          setTableInfo(tbl);
        } catch { }
      }
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
      runStaggerAnimation();
    }
  }, [user, tableId]);

  useEffect(() => {
    fetchData();
    const unsubPricing = socketService.onPricingChange(() => {
      fetchData(true);
    });
    return () => unsubPricing();
  }, [fetchData]);

  // ── Socket: actualizar pedido activo ──────────────────────────
  useEffect(() => {
    if (!activeOrder?.id) return;
    const unsub = socketService.onOrderUpdate((updated) => {
      if (updated?.id === activeOrder.id || updated?._id === activeOrder.id) {
        setActiveOrder((prev) => prev ? { ...prev, ...updated } : prev);
      }
    });
    return () => unsub();
  }, [activeOrder?.id]);

  // ── Navegación ────────────────────────────────────────────────
  const goToCarta = () => navigation.navigate('Carta');
  const goToPedidos = () => navigation.navigate('Pedidos');
  const goToReservas = () => navigation.navigate('Reservas');
  const goToCuenta = () => navigation.navigate('Cuenta');

  const handleCartaCategory = (catId: string) => {
    setSelectedCategory(catId);
    navigation.navigate('Carta');
  };

  // ── MesaCard handlers ─────────────────────────────────────────
  const handleCallWaiter = () => {
    try { Haptics.selectionAsync(); } catch { }
    setHomeToast('Se notificó al personal. En breve se acercan.');
  };

  const handleRepeatRound = () => {
    const cart = useCartStore.getState().cart;
    if (cart.length === 0) {
      Alert.alert('Sin ronda anterior', 'No hay ronda anterior en el carrito.');
      return;
    }
    Alert.alert(
      'Repetir Ronda',
      'Se agregarán los mismos productos al carrito',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: () => {
            cart.forEach((item) => useCartStore.getState().addToCart(item));
            navigation.navigate('Pedidos');
          },
        },
      ]
    );
  };

  // ── Customizer confirm ────────────────────────────────────────
  const handleCustomizerConfirm = (
    product: ProductPublicDTO,
    quantity: number,
    notes: string
  ) => {
    const pricing = getProductPricingDisplay(product);
    useCartStore.getState().addToCart({
      productId: product.id,
      name: product.name,
      price: pricing.currentPrice,
      originalPrice: pricing.listPrice,
      promoType: pricing.promoType,
      promoLabel: pricing.badgeLabel ?? undefined,
      promoName: pricing.promoName,
      image: product.image,
      notes,
      quantity,
    });
    setHomeToast(`${product.name} agregado al pedido`);
  };

  // ── Session chip (destino del pedido) ─────────────────────────
  const zoneLabel = tableInfo?.location
    ? tableInfo.location.charAt(0).toUpperCase() + tableInfo.location.slice(1)
    : undefined;

  const hasTable = tableNumber != null;

  const chipMeta = hasTable
    ? {
      ...SERVICE_MODE_META.table,
      label: `Mesa #${tableNumber}${zoneLabel ? ` · ${zoneLabel}` : ''}`,
      border: NocturneColors.emberBorder,
    }
    : serviceMode === 'bar'
      ? { ...SERVICE_MODE_META.bar, border: NocturneColors.infoMuted }
      : {
        ...SERVICE_MODE_META.table,
        label: 'Sin mesa',
        color: Colors.onSurfaceVariant,
        bg: Colors.surfaceContainerHighest,
        border: Colors.outlineVariant,
      };

  const ChipIcon = chipMeta.icon;

  // ── Imagen hero: primer destacado o primera promo ─────────────
  const heroImageUri =
    featuredProducts[0]?.image ||
    promos[0]?.applicableProducts?.[0]?.image ||
    undefined;

  // ── Render: skeleton de carga ─────────────────────────────────
  const renderSkeleton = () => (
    <View style={{ gap: Spacing.md }}>
      {/* Hero inmersivo */}
      <NSkeleton height={280} radius={Radius.xxl} />
      {/* HeroCarousel de promos */}
      <NSkeleton height={Spacing.heroCarouselHeight} radius={Radius.xl} />
      {/* QuickAccessTiles */}
      <NSkeleton height={96} radius={Radius.xl} />
      {/* PedidoActivoBanner / MesaCard */}
      <NSkeleton height={72} radius={Radius.xl} />
      {/* Carrusel "De la barra esta noche" */}
      <NSkeleton height={200} radius={Radius.xl} />
      {/* Grid "Clásicos de la casa" */}
      <NSkeleton height={300} radius={Radius.xl} />
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <NToast
        visible={!!homeToast}
        message={homeToast ?? ''}
        variant="info"
        onHide={() => setHomeToast(null)}
      />

      {/* ── Top Bar ───────────────────────────────────── */}
      <Animated.View style={[styles.topBar, { opacity: anim.header }]}>
        <View style={styles.topLeft}>
          <View style={styles.brandDot}>
            <Sparkles size={14} color={Colors.primary} />
          </View>
          <Text style={styles.brandName}>Nebula</Text>

          {/* Chip de sesión — abre FulfillmentSheet */}
          <TouchableOpacity
            style={[styles.sessionChip, { backgroundColor: chipMeta.bg, borderColor: chipMeta.border }]}
            onPress={() => {
              try { Haptics.selectionAsync(); } catch { }
              setShowFulfillment(true);
            }}
            activeOpacity={0.8}
          >
            <ChipIcon size={12} color={chipMeta.color} />
            <Text
              style={[styles.sessionChipText, { color: chipMeta.color }]}
              numberOfLines={1}
            >
              {chipMeta.label}
            </Text>
            {hasTable && (
              <Animated.View
                style={[
                  styles.pulsingDot,
                  { transform: [{ scale: pulseAnim }] },
                ]}
              />
            )}
            <ChevronDown size={12} color={chipMeta.color} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity onPress={goToCuenta} style={styles.avatarBtn}>
          {user?.avatar ? (
            <Image
              source={{ uri: user.avatar }}
              style={styles.avatarImg}
              contentFit="cover"
              cachePolicy="memory-disk"
              transition={150}
            />
          ) : (
            <View style={styles.avatarInitials}>
              <Text style={styles.avatarInitialsText}>
                {user?.name?.charAt(0)?.toUpperCase() ?? '?'}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </Animated.View>

      {/* ── Scroll principal ──────────────────────────── */}
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: tabBarHeight + Spacing.xxl },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchData(true)}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }
      >
        {loading ? renderSkeleton() : (
          <>
            {/* ── 1. IMMERSIVE HERO ─────────────────────────────── */}
            <ImmersiveHero
              imageUri={heroImageUri}
              greeting={`${getGreeting()}${user ? `, ${user.name.split(' ')[0]}` : ''}`}
              sub="¿Qué te gustaría disfrutar hoy?"
              mesaLabel={hasTable ? chipMeta.label : undefined}
              onCTAPress={goToCarta}
              animStyle={{
                opacity: anim.greeting.o,
                transform: [{ translateY: anim.greeting.y }],
              }}
              style={styles.heroBleed}
            />

            {/* ── Aviso de error de carga ──────────────────── */}
            {loadError && (
              <View style={styles.loadErrorBanner} accessibilityRole="alert">
                <AlertTriangle size={16} color={Colors.warning} />
                <Text style={styles.loadErrorText}>
                  No pudimos actualizar las recomendaciones
                </Text>
                <NButton
                  label="Reintentar"
                  onPress={() => fetchData(true)}
                  variant="ghost"
                  size="sm"
                />
              </View>
            )}

            {/* ── 2. PROMOS — HeroCarousel ──────────────────── */}
            <Animated.View
              style={{
                opacity: anim.promo.o,
                transform: [{ translateY: anim.promo.y }],
              }}
            >
              <HeroCarousel
                slides={promos.map((p) => ({
                  id: p.id,
                  title: p.name,
                  subtitle: p.description,
                  benefit: promoBenefit(p),
                  validUntil: promoValidUntil(p),
                  onPress: goToCarta,
                }))}
              />
            </Animated.View>

            {/* ── 3. QUICK ACCESS TILES ─────────────────────── */}
            <Animated.View
              style={{
                opacity: anim.quick.o,
                transform: [{ scale: anim.quick.s }],
              }}
            >
              <QuickAccessTiles
                onCartaPress={goToCarta}
                onReservasPress={goToReservas}
              />
            </Animated.View>

            {/* ── 4. PEDIDO ACTIVO + MESA ───────────────────── */}
            <Animated.View
              style={{
                opacity: anim.mesa.o,
                transform: [{ translateY: anim.mesa.y }],
                gap: Spacing.sm,
              }}
            >
              {activeOrder && (
                <PedidoActivoBanner
                  order={activeOrder}
                  onPress={goToPedidos}
                  estimatedMinutes={15}
                />
              )}
              {tableNumber != null && (
                <MesaCard
                  tableNumber={tableNumber}
                  zone={zoneLabel ? `Zona ${zoneLabel}` : undefined}
                  totalAmount={tableInfo?.totalAmount}
                  onViewConsumos={goToPedidos}
                  onCallWaiter={handleCallWaiter}
                  onRepeatRound={handleRepeatRound}
                />
              )}
            </Animated.View>

            {/* ── 5. "DE LA BARRA ESTA NOCHE" — carrusel ───────
                Antes: "Selección del Sommelier"              */}
            {featuredProducts.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeaderRow}>
                  <View>
                    <Text style={styles.sectionTitle}>De la barra esta noche</Text>
                    <Text style={styles.sectionSub}>
                      Recomendaciones exclusivas de nuestra barra y cocina
                    </Text>
                  </View>
                  <TouchableOpacity onPress={goToCarta} style={styles.seeAllBtn}>
                    <Text style={styles.seeAllText}>Ver todo</Text>
                  </TouchableOpacity>
                </View>

                <FlatList
                  data={featuredProducts}
                  horizontal
                  keyExtractor={(item) => item.id}
                  showsHorizontalScrollIndicator={false}
                  snapToInterval={sommelierCardWidth + Spacing.gridGap}
                  decelerationRate="fast"
                  style={styles.sommelierCarousel}
                  contentContainerStyle={styles.sommelierCarouselContent}
                  renderItem={({ item, index }) => {
                    const s = anim.sommelier[Math.min(index, anim.sommelier.length - 1)];
                    return (
                      <Animated.View
                        style={{
                          width: sommelierCardWidth,
                          opacity: s.o,
                          transform: [{ translateY: s.y }],
                        }}
                      >
                        <SommelierCard
                          product={item}
                          onAdd={(p) => setCustomizerProduct(p)}
                          onPress={() => navigation.navigate('Carta')}
                          featureBadge={
                            item.type === 'drink' ? 'COCKTAIL ESTRELLA' : 'PLATO DEL CHEF'
                          }
                        />
                      </Animated.View>
                    );
                  }}
                />
              </View>
            )}

            {/* ── 6. "CLÁSICOS DE LA CASA" — grid ──────────────
                Antes: "Lo más pedido"                        */}
            {featuredProducts.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeaderRow}>
                  <View>
                    <Text style={styles.sectionTitle}>Clásicos de la casa</Text>
                    <Text style={styles.sectionSub}>Los favoritos que nunca fallan</Text>
                  </View>
                  <TouchableOpacity onPress={goToCarta} style={styles.seeAllBtn}>
                    <Text style={styles.seeAllText}>Ver todo</Text>
                  </TouchableOpacity>
                </View>
                <FlatList
                  key={`featured-${productColumns}`}
                  data={featuredProducts.slice(0, 4)}
                  numColumns={productColumns}
                  keyExtractor={(item) => item.id}
                  scrollEnabled={false}
                  columnWrapperStyle={productColumns > 1 ? { gap: Spacing.gridGap } : undefined}
                  ItemSeparatorComponent={() => <View style={{ height: Spacing.gridGap }} />}
                  renderItem={({ item }) => (
                    <View style={{ flex: 1 }}>
                      <ProductGridCard
                        product={item}
                        isFavorite={false}
                        cartQty={useCartStore.getState().cart.find((l) => l.productId === item.id)?.quantity ?? 0}
                        onAdd={(p) =>
                          useCartStore.getState().addToCart({
                            productId: p.id,
                            name: p.name,
                            price: p.dynamicPrice ?? p.price,
                            image: p.image,
                            notes: '',
                            quantity: 1,
                          })
                        }
                        onRemove={(p) => {
                          const qty = useCartStore.getState().cart.find((l) => l.productId === p.id)?.quantity ?? 0;
                          if (qty <= 1) useCartStore.getState().removeFromCart(p.id);
                          else useCartStore.getState().setLineQty(p.id, qty - 1);
                        }}
                        onPress={() => navigation.navigate('Carta')}
                      />
                    </View>
                  )}
                />
              </View>
            )}

            {/* ── 7. RULETA CTA — medallón elegante ───────────────── */}
            <AnimatedTouchable
              style={[styles.rouletteCard, ruletaPress.animatedStyle]}
              onPress={() => setShowRoulette(true)}
              onPressIn={ruletaPress.onPressIn}
              onPressOut={ruletaPress.onPressOut}
              activeOpacity={0.88}
              accessibilityRole="button"
              accessibilityLabel="Abrir la ruleta de cócteles"
            >
              <View style={styles.roulettLeft}>
                <View style={styles.rouletteIconWrap}>
                  <LinearGradient
                    colors={['rgba(255, 122, 61, 0.25)', 'rgba(158, 45, 72, 0.22)']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <Sparkles size={26} color={NocturneColors.vipGold} />
                </View>
                <View style={styles.roulettTextCol}>
                  <View style={styles.rouletteTitleRow}>
                    <Text style={styles.rouletteTitle}>Ruleta Nebula</Text>
                    <View style={styles.roulettePill}>
                      <Text style={styles.roulettePillText}>GIRÁ Y GANÁ</Text>
                    </View>
                  </View>
                  <Text style={styles.rouletteSub}>
                    Girá y dejá que la noche elija por vos
                  </Text>
                </View>
              </View>
              <ChevronRight size={20} color={Colors.primary} />
            </AnimatedTouchable>
          </>
        )}
      </ScrollView>

      {/* ── Modal Ruleta ──────────────────────────────────────── */}
      <Modal
        visible={showRoulette}
        animationType="slide"
        onRequestClose={() => setShowRoulette(false)}
      >
        <RouletteScreen onClose={() => setShowRoulette(false)} />
      </Modal>

      {/* ── ProductCustomizerSheet ──────────────────────────── */}
      <ProductCustomizerSheet
        visible={!!customizerProduct}
        product={customizerProduct}
        onClose={() => setCustomizerProduct(null)}
        onConfirm={handleCustomizerConfirm}
      />

      {/* ── FulfillmentSheet — ¿Cómo recibís tu pedido? ── */}
      <FulfillmentSheet
        visible={showFulfillment}
        onClose={() => setShowFulfillment(false)}
        onOpenScanner={() => setShowQR(true)}
      />

      {/* ── Modal QR Scanner ────────────────────────────────── */}
      <Modal
        visible={showQR}
        animationType="slide"
        onRequestClose={() => setShowQR(false)}
      >
        <QRScannerScreen
          onClose={() => setShowQR(false)}
          onSuccess={() => {
            setShowQR(false);
            setHomeToast('Mesa conectada. Ya podés pedir desde tu mesa.');
          }}
        />
      </Modal>
    </SafeAreaView>
  );
}

// ── Estilos ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },

  // ── Aviso de error de carga ───────────────────────────────────
  loadErrorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.smMd,
    backgroundColor: NocturneColors.warningMuted,
    borderWidth: 1,
    borderColor: NocturneColors.warningBorder,
    borderRadius: Radius.lg,
    padding: Spacing.smMd,
  },
  loadErrorText: {
    ...Typography.bodySm,
    color: Colors.onSurfaceVariant,
    flex: 1,
  },

  // ── Top bar ────────────────────────────────────────────────────
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.gutter,
    paddingVertical: Spacing.smMd,
    backgroundColor: NocturneColors.surfaceElevated,
    borderBottomWidth: 1,
    borderBottomColor: NocturneColors.borderSubtle,
  },
  topLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginRight: Spacing.sm,
  },
  brandDot: {
    width: 28,
    height: 28,
    borderRadius: Radius.full,
    backgroundColor: NocturneColors.emberMuted,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: NocturneColors.emberBorder,
  },
  brandName: {
    ...Typography.headlineSm,
    color: Colors.primary,
    letterSpacing: 1,
  },
  sessionChip: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: Radius.full,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
  },
  sessionChipText: {
    ...Typography.labelSm,
    textTransform: 'none' as const,
    flexShrink: 1,
  },
  pulsingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.success,
  },
  avatarBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: NocturneColors.emberBorder,
    backgroundColor: Colors.surfaceContainerHigh,
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarInitials: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.primaryContainer,
  },
  avatarInitialsText: {
    ...Typography.labelLg,
    color: Colors.onPrimary,
  },

  // ── Scroll ─────────────────────────────────────────────────────
  scroll: {
    paddingHorizontal: Spacing.gutter,
    paddingTop: 0,
    gap: Spacing.md,
  },

  // ── Hero: sangrando el gutter del scroll ──────────────────────
  heroBleed: {
    marginHorizontal: -Spacing.gutter,
    marginTop: 0,
  },

  // ── Sections ───────────────────────────────────────────────────
  section: { gap: Spacing.sm },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  sectionTitle: { ...Typography.headlineSm, color: Colors.onSurface },
  sectionSub: { ...Typography.bodySm, color: Colors.onSurfaceVariant },
  seeAllBtn: { paddingTop: 2 },
  seeAllText: { ...Typography.labelMd, color: Colors.primary },
  sommelierCarousel: { marginHorizontal: -Spacing.gutter },
  sommelierCarouselContent: { paddingHorizontal: Spacing.gutter, gap: Spacing.gridGap },

  // ── Ruleta CTA (ampliada) ──────────────────────────────────────
  rouletteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceContainerHigh,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    ...(Elevation.card as object),
  },
  roulettLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.smMd,
    flex: 1,
  },
  roulettTextCol: {
    flex: 1,
    gap: 2,
  },
  rouletteIconWrap: {
    width:           54,
    height:          54,
    borderRadius:    27,
    overflow:        'hidden',
    justifyContent:  'center',
    alignItems:      'center',
    borderWidth:     1,
    borderColor:     'rgba(232, 197, 116, 0.45)',
  },
  rouletteTitleRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           8,
  },
  roulettePill: {
    backgroundColor:   'rgba(255, 122, 61, 0.16)',
    borderWidth:       1,
    borderColor:       'rgba(255, 122, 61, 0.40)',
    borderRadius:      Radius.full,
    paddingHorizontal: 7,
    paddingVertical:   2,
  },
  roulettePillText: {
    fontSize:      9,
    fontWeight:    '700',
    color:         Colors.primary,
    letterSpacing: 0.6,
  },
  rouletteTitle: { ...Typography.headlineLg, color: Colors.onSurface },
  rouletteSub: { ...Typography.bodyMd, color: Colors.onSurfaceVariant },
});
