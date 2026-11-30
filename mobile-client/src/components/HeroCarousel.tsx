// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — HeroCarousel
// Carrusel horizontal con auto-avance y dots animados. Slides con imagen
// full-bleed (expo-image), overlay degradado real y benefit pill ember.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useRef, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
  Animated,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';

import { Colors, NocturneColors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { Spacing, Radius } from '../theme/spacing';
import { Gradients } from '../theme/gradients';
import { Motion } from '../theme/motion';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { NBadge } from './shared/NBadge';

export interface HeroSlide {
  id:        string;
  imageUri?: string;
  title:     string;
  subtitle?: string;
  /** Beneficio explícito de la promo ("2x1", "-20% OFF"). */
  benefit?:  string;
  /** Vigencia legible ("Vigente hasta 31/10"). */
  validUntil?: string;
  onPress?:  () => void;
}

interface HeroCarouselProps {
  slides:   HeroSlide[];
  height?:  number;
}

// ── Placeholder slide ─────────────────────────────────────────────────────────
function PlaceholderSlide({ height, width }: { height: number; width: number }) {
  return (
    <View style={[pStyles.placeholder, { width, height }]}>
      <LinearGradient
        {...Gradients.cardSheen}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View style={pStyles.placeholderContent}>
        <Text style={pStyles.placeholderTitle}>Nebula</Text>
        <Text style={pStyles.placeholderSub}>Bienvenido a la experiencia</Text>
      </View>
    </View>
  );
}

const pStyles = StyleSheet.create({
  placeholder: {
    backgroundColor: NocturneColors.surfaceContainerLowest,
    justifyContent:  'center',
    alignItems:      'center',
  },
  placeholderContent: { alignItems: 'center', gap: Spacing.sm },
  placeholderTitle: {
    ...Typography.displaySm,
    color: Colors.primary,
  },
  placeholderSub: {
    ...Typography.bodyMd,
    color: Colors.onSurfaceVariant,
  },
});

// ── HeroCarousel ──────────────────────────────────────────────────────────────
export function HeroCarousel({ slides, height = Spacing.heroCarouselHeight }: HeroCarouselProps) {
  const flatListRef = useRef<FlatList<HeroSlide>>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const { width: windowWidth } = useWindowDimensions();
  const [carouselWidth, setCarouselWidth] = useState(windowWidth);
  const reduceMotion = useReducedMotion();

  // Animated opacity values for each dot
  const dotAnims = useRef(
    (slides.length > 0 ? slides : [{ id: '__placeholder' }]).map(
      (_, i) => new Animated.Value(i === 0 ? 1 : 0.35)
    )
  ).current;

  const updateDots = (index: number) => {
    dotAnims.forEach((anim, i) => {
      if (reduceMotion) {
        anim.setValue(i === index ? 1 : 0.35);
        return;
      }
      Animated.timing(anim, {
        toValue:         i === index ? 1 : 0.35,
        duration:        Motion.base,
        useNativeDriver: true,
      }).start();
    });
  };

  // Auto-advance every 3200ms
  useEffect(() => {
    if (slides.length <= 1 || reduceMotion) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => {
        const next = (prev + 1) % slides.length;
        flatListRef.current?.scrollToOffset({
          offset:   next * carouselWidth,
          animated: true,
        });
        updateDots(next);
        return next;
      });
    }, 3200);

    return () => clearInterval(interval);
  }, [slides.length, carouselWidth, reduceMotion]);

  // Altura adaptativa: si las promos no traen foto, usamos una tarjeta editorial compacta
  const hasAnyImage = slides.some((s) => Boolean(s.imageUri));
  const cardHeight  = hasAnyImage ? height : 154;

  // If no slides, render a single placeholder
  if (slides.length === 0) {
    return (
      <View style={{ height: cardHeight }} onLayout={(e) => setCarouselWidth(e.nativeEvent.layout.width)}>
        <PlaceholderSlide height={cardHeight} width={carouselWidth} />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.carouselShell,
        { height: cardHeight },
      ]}
      onLayout={(e) => setCarouselWidth(e.nativeEvent.layout.width)}
    >
      <FlatList
        ref={flatListRef}
        data={slides}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        snapToInterval={carouselWidth}
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onMomentumScrollEnd={(e) => {
          const newIndex = Math.round(e.nativeEvent.contentOffset.x / carouselWidth);
          setCurrentIndex(newIndex);
          updateDots(newIndex);
        }}
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={item.onPress ? 0.85 : 1}
            onPress={item.onPress}
            accessibilityRole={item.onPress ? "button" : "image"}
            accessibilityLabel={item.onPress ? `Ver promoción: ${item.title}` : item.title}
            accessibilityHint={item.onPress ? 'Abre la carta con esta promoción' : undefined}
            style={{ width: carouselWidth, height: cardHeight }}
          >
            {item.imageUri ? (
              <>
                <Image
                  source={{ uri: item.imageUri }}
                  style={{ width: carouselWidth, height: cardHeight }}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                  transition={150}
                />
                <LinearGradient
                  {...Gradients.heroOverlay}
                  style={StyleSheet.absoluteFill}
                  pointerEvents="none"
                />
              </>
            ) : (
              <LinearGradient
                colors={['#2C121E', '#18101C', '#100D14']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
              >
                <View style={styles.editorialGlow} />
              </LinearGradient>
            )}
            {/* Beneficio de la promo */}
            {item.benefit ? (
              <View style={styles.benefitPosition}>
                <NBadge label={item.benefit} tone="ember" solid />
              </View>
            ) : null}
            {/* Text */}
            <View style={styles.slideTextWrap}>
              <Text style={styles.slideTitle} numberOfLines={2}>{item.title}</Text>
              {item.subtitle ? (
                <Text style={styles.slideSub} numberOfLines={2}>{item.subtitle}</Text>
              ) : null}
              <View style={styles.slideFooterRow}>
                {item.validUntil ? (
                  <Text style={styles.validText}>{item.validUntil}</Text>
                ) : (
                  <View />
                )}
                {item.onPress && (
                  <Text style={styles.ctaHint}>Ver en carta →</Text>
                )}
              </View>
            </View>
          </TouchableOpacity>
        )}
      />

      {/* Dot indicators */}
      {slides.length > 1 && (
        <View style={styles.dotsRow}>
          {slides.map((_, i) => (
            <Animated.View
              key={i}
              style={[
                styles.dot,
                {
                  opacity: dotAnims[i],
                  width:   i === currentIndex ? 20 : 6,
                },
              ]}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  carouselShell: {
    overflow:     'hidden',
    borderRadius: Radius.xl,
    borderWidth:  1,
    borderColor:  NocturneColors.emberBorder,
  },
  editorialGlow: {
    position:        'absolute',
    top:             -40,
    right:           -30,
    width:           160,
    height:          160,
    borderRadius:    80,
    backgroundColor: 'rgba(255, 122, 61, 0.14)',
  },
  slideTextWrap: {
    position:          'absolute',
    bottom:            Spacing.md,
    left:              Spacing.md,
    right:             Spacing.md,
    gap:               4,
  },
  slideFooterRow: {
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'space-between',
    marginTop:      4,
  },
  ctaHint: {
    ...Typography.labelSm,
    color:      Colors.primary,
    fontWeight: '700',
  },
  slideTitle: {
    ...Typography.headlineSm,
    color: Colors.onSurface,
  },
  slideSub: {
    ...Typography.bodySm,
    color: Colors.onSurfaceVariant,
  },
  dotsRow: {
    position:       'absolute',
    bottom:         Spacing.sm,
    alignSelf:      'center',
    flexDirection:  'row',
    gap:            5,
    alignItems:     'center',
  },
  dot: {
    height:          6,
    borderRadius:    3,
    backgroundColor: Colors.primary,
  },
  benefitPosition: {
    position: 'absolute',
    top:      Spacing.smMd,
    left:     Spacing.smMd,
  },
  validText: {
    ...Typography.bodySm,
    color: Colors.onSurfaceVariant,
  },
});

export default HeroCarousel;
