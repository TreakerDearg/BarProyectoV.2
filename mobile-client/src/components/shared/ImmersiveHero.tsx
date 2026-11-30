// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — ImmersiveHero (v4: Nocturne Obsidian & Liquid Amber)
// Hero dinámico para HomeScreen: altura adaptativa si hay imagen o formato compacto
// con resplandor ambarino si no hay imagen, manteniendo el contenido visible arriba del pliegue.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  useWindowDimensions,
  type ViewStyle,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { MapPin, Sparkles } from 'lucide-react-native';

import { Colors, NocturneColors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { Spacing, Radius } from '../../theme/spacing';
import { Gradients } from '../../theme/gradients';
import { NButton } from './NButton';

interface ImmersiveHeroProps {
  imageUri?:    string;
  greeting:     string;
  sub:          string;
  mesaLabel?:   string;
  onCTAPress:   () => void;
  animStyle?:   ViewStyle | object;
  style?:       ViewStyle;
}

export function ImmersiveHero({
  imageUri,
  greeting,
  sub,
  mesaLabel,
  onCTAPress,
  animStyle,
  style,
}: ImmersiveHeroProps) {
  const { height: screenHeight } = useWindowDimensions();
  // Si no hay imagen, reducimos la altura a un elegante banner compacto para destacar promos y accesos
  const heroHeight = imageUri ? Math.min(Math.round(screenHeight * 0.40), 320) : 172;

  return (
    <Animated.View
      style={[
        styles.container,
        { height: heroHeight },
        animStyle,
        style,
      ]}
    >
      {/* Fondo: imagen o atmósfera de resplandor ambarino */}
      {imageUri ? (
        <Image
          source={{ uri: imageUri }}
          style={styles.fill}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={200}
        />
      ) : (
        <View style={styles.ambientAtmosphere}>
          <LinearGradient
            colors={['rgba(255, 122, 61, 0.18)', 'rgba(158, 45, 72, 0.08)', NocturneColors.background]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.fill}
          />
          <View style={styles.ambientGlowOrb} />
        </View>
      )}

      {/* Degradado superior para legibilidad */}
      <LinearGradient
        colors={Gradients.nightWash.colors as any}
        start={Gradients.nightWash.start}
        end={Gradients.nightWash.end}
        style={styles.washTop}
        pointerEvents="none"
      />

      {/* Hero overlay inferior */}
      <LinearGradient
        colors={Gradients.heroOverlay.colors as any}
        locations={Gradients.heroOverlay.locations as any}
        start={Gradients.heroOverlay.start}
        end={Gradients.heroOverlay.end}
        style={styles.overlayBottom}
        pointerEvents="none"
      />

      {/* Contenido */}
      <View style={styles.content}>
        {mesaLabel && (
          <View style={styles.mesaChip}>
            <MapPin size={11} color={Colors.primary} />
            <Text style={styles.mesaChipText} numberOfLines={1}>
              {mesaLabel}
            </Text>
          </View>
        )}

        <Text style={styles.greeting} numberOfLines={2}>
          {greeting}
        </Text>

        <Text style={styles.sub} numberOfLines={1}>
          {sub}
        </Text>

        <View style={styles.ctaWrap}>
          <NButton
            label="Explorar la carta →"
            onPress={onCTAPress}
            variant="primary"
            size="md"
          />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow:                'hidden',
    backgroundColor:         NocturneColors.surfaceContainerLowest,
    borderBottomLeftRadius:  Radius.xxl,
    borderBottomRightRadius: Radius.xxl,
    borderBottomWidth:       1,
    borderColor:             NocturneColors.borderSubtle,
  },
  fill: {
    position: 'absolute',
    top:      0,
    left:     0,
    right:    0,
    bottom:   0,
  },
  ambientAtmosphere: {
    ...StyleSheet.absoluteFill,
  },
  ambientGlowOrb: {
    position:        'absolute',
    top:             -30,
    right:           -30,
    width:           180,
    height:          180,
    borderRadius:    90,
    backgroundColor: NocturneColors.emberGlow,
    opacity:         0.6,
  },
  washTop: {
    position: 'absolute',
    top:      0,
    left:     0,
    right:    0,
    height:   '40%',
  },
  overlayBottom: {
    position: 'absolute',
    bottom:   0,
    left:     0,
    right:    0,
    height:   '60%',
  },
  content: {
    position:          'absolute',
    bottom:            0,
    left:              0,
    right:             0,
    paddingHorizontal: Spacing.gutter,
    paddingBottom:     Spacing.lg,
    gap:               Spacing.xs,
  },
  mesaChip: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               5,
    alignSelf:         'flex-start',
    backgroundColor:   NocturneColors.emberMuted,
    borderWidth:       1,
    borderColor:       Colors.emberBorder,
    borderRadius:      Radius.full,
    paddingHorizontal: 10,
    paddingVertical:   4,
    marginBottom:      2,
  },
  mesaChipText: {
    ...Typography.labelMd,
    color:         Colors.primary,
    textTransform: 'none' as const,
    letterSpacing: 0,
  },
  greeting: {
    ...Typography.displayLg,
    color: NocturneColors.onSurface,
  },
  sub: {
    ...Typography.bodyMd,
    color: NocturneColors.onSurfaceVariant,
  },
  ctaWrap: {
    marginTop: Spacing.xs,
    alignSelf: 'flex-start',
  },
});

export default ImmersiveHero;
