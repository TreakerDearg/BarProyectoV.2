// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — MobileWheel (v4 — Reanimated)
//
// Arquitectura:
//   <View size×size>                         ← contenedor
//     <Animated.View rotate={spinDeg}>       ← ROTA: segmentos + hub (Reanimated)
//       <Svg>…segments…hub…</Svg>
//     </Animated.View>
//     <Svg absoluteFill>                     ← ESTÁTICO: anillos + remaches
//       …rings…rivets…
//     </Svg>
//     <Animated.View bounce={pointerBounce}> ← BOUNCE pointer (Reanimated)
//       <Svg>…pointer…</Svg>
//     </Animated.View>
//     <Animated.View glow={hubScale}>        ← HUB PULSE GLOW (Reanimated)
//     <WheelChaseRing absoluteFill />        ← luces chase (Reanimated)
//   </View>
// ─────────────────────────────────────────────────────────────────────────────

import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, {
  Path, Circle, Text as SvgText, TSpan, Polygon,
  Defs, LinearGradient, Stop,
} from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withSequence,
  withRepeat,
  Easing,
  type SharedValue,
} from 'react-native-reanimated';

import { Colors, NocturneColors } from '../../theme/colors';
import type { RouletteDrinkDTO } from '../../types/api';
import { WheelChaseRing } from './WheelChaseRing';

// ── Helpers ───────────────────────────────────────────────────────────────────
const HEX_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

function segmentFill(drink: RouletteDrinkDTO, index: number): string {
  // Si la rareza es LEGENDARY usamos siempre el gradiente dorado líquido
  if (drink.rarity === 'LEGENDARY') return 'url(#grad_LEGENDARY)';
  if (drink.rarity === 'EPIC') return index % 2 === 0 ? 'url(#grad_EPIC_A)' : 'url(#grad_EPIC_B)';
  if (drink.rarity === 'RARE') return index % 2 === 0 ? 'url(#grad_RARE_A)' : 'url(#grad_RARE_B)';
  return index % 2 === 0 ? 'url(#grad_COMMON_A)' : 'url(#grad_COMMON_B)';
}

function arcPath(cx: number, cy: number, r: number, startDeg: number, sweepDeg: number): string {
  const s = (startDeg * Math.PI) / 180;
  const e = ((startDeg + sweepDeg) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(s);
  const y1 = cy + r * Math.sin(s);
  const x2 = cx + r * Math.cos(e);
  const y2 = cy + r * Math.sin(e);
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${sweepDeg > 180 ? 1 : 0} 1 ${x2} ${y2} Z`;
}

function formatDrinkLabel(name: string): { line1: string; line2?: string } {
  const trimmed = name.trim();
  const words = trimmed.split(' ');
  if (words.length === 1 || trimmed.length <= 11) {
    return { line1: trimmed.slice(0, 13) };
  }
  const line1 = words[0];
  const line2 = words.slice(1).join(' ').slice(0, 12);
  return { line1, line2 };
}

const RARITY_RING_COLOR: Record<string, string> = {
  COMMON: Colors.outline,
  RARE: Colors.info,
  EPIC: Colors.wine,
  LEGENDARY: NocturneColors.vipGold,
};
const RARITY_HUB_FILL: Record<string, string> = {
  COMMON: NocturneColors.surfaceContainerLow,
  RARE: NocturneColors.infoMuted,
  EPIC: NocturneColors.wineMuted,
  LEGENDARY: NocturneColors.vipGoldMuted,
};

// ── Props ─────────────────────────────────────────────────────────────────────
interface MobileWheelProps {
  drinks: RouletteDrinkDTO[];
  spinAnim: SharedValue<number>;   // grados absolutos (crece continuamente)
  phase?: string;
  resultRarity?: string;
  size?: number;
}

export const MobileWheel: React.FC<MobileWheelProps> = ({
  drinks,
  spinAnim,
  phase = 'idle',
  resultRarity = 'COMMON',
  size = 300,
}) => {
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 10;
  const hubR = size / 8;

  // ── Wheel rotation (Reanimated) ───────────────────────────────────────────
  const wheelStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spinAnim.value}deg` }],
  }));

  // ── Pointer bounce (Reanimated) ───────────────────────────────────────────
  const pointerBounce = useSharedValue(0);

  useEffect(() => {
    if (phase === 'result') {
      pointerBounce.value = withSequence(
        withTiming(-10, { duration: 80, easing: Easing.out(Easing.ease) }),
        withSpring(0, { damping: 3, mass: 0.5 }),
      );
    }
  }, [phase]);

  const pointerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: pointerBounce.value }],
  }));

  // ── Hub pulse (Reanimated) ────────────────────────────────────────────────
  const hubScale = useSharedValue(1);

  useEffect(() => {
    if (phase === 'spinning') {
      hubScale.value = withRepeat(
        withSequence(
          withTiming(1.12, { duration: 300 }),
          withTiming(1.0, { duration: 300 }),
        ),
        -1,   // infinito
        false,
      );
    } else {
      hubScale.value = withTiming(1.0, { duration: 250 });
    }
  }, [phase]);

  const hubGlowStyle = useAnimatedStyle(() => ({
    transform: [{ scale: hubScale.value }],
  }));

  // ── Colores reactivos ─────────────────────────────────────────────────────
  const ringColor = phase === 'result'
    ? (RARITY_RING_COLOR[resultRarity] ?? Colors.primaryContainer)
    : Colors.primaryContainer;

  const hubFill = phase === 'result'
    ? (RARITY_HUB_FILL[resultRarity] ?? NocturneColors.surfaceContainerLowest)
    : NocturneColors.surfaceContainerLowest;

  // ── Segmentos (distribución visual uniforme para legibilidad) ─────────────
  const count = drinks.length || 1;
  const sweep = 360 / count;
  const segments = drinks.map((drink, idx) => {
    const start = -90 + idx * sweep;
    return { drink, start, sweep, fill: segmentFill(drink, idx) };
  });

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <View style={{ width: size, height: size }}>

      {/* Capa 1: wheel rotante */}
      <Animated.View style={[StyleSheet.absoluteFill, wheelStyle]}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <Defs>
            {/* Common: Obsidian & Smokey Velvet */}
            <LinearGradient id="grad_COMMON_A" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor="#26202D" />
              <Stop offset="100%" stopColor="#15111B" />
            </LinearGradient>
            <LinearGradient id="grad_COMMON_B" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor="#302838" />
              <Stop offset="100%" stopColor="#1C1623" />
            </LinearGradient>

            {/* Rare: Electric Sapphire */}
            <LinearGradient id="grad_RARE_A" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor="#1C527F" />
              <Stop offset="100%" stopColor="#0B273F" />
            </LinearGradient>
            <LinearGradient id="grad_RARE_B" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor="#24649A" />
              <Stop offset="100%" stopColor="#103657" />
            </LinearGradient>

            {/* Epic: Velvet Wine & Crimson */}
            <LinearGradient id="grad_EPIC_A" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor="#802138" />
              <Stop offset="100%" stopColor="#450E1C" />
            </LinearGradient>
            <LinearGradient id="grad_EPIC_B" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor="#9B2945" />
              <Stop offset="100%" stopColor="#571223" />
            </LinearGradient>

            {/* Legendary: Molten Liquid Amber & Gold */}
            <LinearGradient id="grad_LEGENDARY" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor="#F3A93B" />
              <Stop offset="50%" stopColor="#D96E14" />
              <Stop offset="100%" stopColor="#8F3C04" />
            </LinearGradient>

            <LinearGradient id="shimmer_seg" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor="rgba(255,255,255,0)" />
              <Stop offset="50%" stopColor="rgba(255,255,255,0.12)" />
              <Stop offset="100%" stopColor="rgba(255,255,255,0)" />
            </LinearGradient>
          </Defs>

          {segments.map(({ drink, start, sweep, fill }, idx) => (
            <React.Fragment key={drink._id + idx}>
              <Path
                d={arcPath(cx, cy, r, start, sweep)}
                fill={fill}
                stroke="rgba(232, 197, 116, 0.35)"
                strokeWidth={1.5}
              />
              <Path
                d={arcPath(cx, cy, r, start, sweep)}
                fill="url(#shimmer_seg)"
                opacity={0.6}
              />
              {sweep > 18 && (() => {
                const midDeg = start + sweep / 2;
                const rad = (midDeg * Math.PI) / 180;
                const tx = cx + r * 0.60 * Math.cos(rad);
                const ty = cy + r * 0.60 * Math.sin(rad);

                // Evitar texto invertido: si el ángulo apunta al hemisferio inferior, corregimos orientación
                const norm = ((midDeg % 360) + 360) % 360;
                const rot = (norm > 90 && norm < 270) ? midDeg - 90 : midDeg + 90;

                const { line1, line2 } = formatDrinkLabel(drink.name);

                return (
                  <SvgText
                    x={tx} y={ty}
                    fill="#FFF5EA"
                    fontSize={size * 0.034}
                    textAnchor="middle"
                    fontWeight="700"
                    transform={`rotate(${rot}, ${tx}, ${ty})`}
                  >
                    {line2 ? (
                      <>
                        <TSpan x={tx} dy={-5}>{line1}</TSpan>
                        <TSpan x={tx} dy={13} fontSize={size * 0.028} fill="rgba(255,245,234,0.85)">{line2}</TSpan>
                      </>
                    ) : (
                      <TSpan x={tx} dy={3}>{line1}</TSpan>
                    )}
                  </SvgText>
                );
              })()}
            </React.Fragment>
          ))}

          {/* Hub central con anillo dorado y monograma N */}
          <Circle cx={cx} cy={cy} r={hubR + 8} fill="#0F0D13" stroke={NocturneColors.vipGold} strokeWidth={2.5} />
          <Circle cx={cx} cy={cy} r={hubR} fill={hubFill} />
          <SvgText x={cx} y={cy + hubR * 0.35} textAnchor="middle" fill={NocturneColors.vipGold} fontSize={hubR * 0.85} fontWeight="900">
            N
          </SvgText>
        </Svg>
      </Animated.View>

      {/* Capa 2: elementos estáticos (anillos + remaches estilo casino VIP) */}
      <Svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Circle cx={cx} cy={cy} r={r + 5} fill="none" stroke={NocturneColors.vipGold} strokeWidth={2.5} />
        <Circle cx={cx} cy={cy} r={r + 9} fill="none" stroke="rgba(255, 122, 61, 0.45)" strokeWidth={1.5} />
        <Circle cx={cx} cy={cy} r={r + 13} fill="none" stroke={NocturneColors.wineGlow} strokeWidth={1} />

        {Array.from({ length: 24 }).map((_, i) => {
          const a = ((i * 15 - 90) * Math.PI) / 180;
          const rx = cx + (r + 8) * Math.cos(a);
          const ry = cy + (r + 8) * Math.sin(a);
          const isGold = i % 2 === 0;
          return (
            <React.Fragment key={`remache_${i}`}>
              <Circle cx={rx} cy={ry} r={4.5} fill="#0A080D" />
              <Circle cx={rx} cy={ry} r={3} fill={isGold ? NocturneColors.vipGold : '#FF7A3D'} opacity={0.95} />
            </React.Fragment>
          );
        })}

        {/* Sombra del pointer */}
        <Polygon points={`${cx - 11},6 ${cx + 11},6 ${cx},34`} fill="rgba(0,0,0,0.60)" />
      </Svg>

      {/* Capa 3: bounce del pointer con punta de daga dorada y ámbar */}
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, pointerStyle]}
      >
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} pointerEvents="none">
          <Polygon points={`${cx - 10},2 ${cx + 10},2 ${cx},28`} fill="#FF7A3D" />
          <Polygon points={`${cx - 8},3 ${cx + 8},3 ${cx},24`} fill={NocturneColors.vipGold} />
          <Polygon points={`${cx - 4},5 ${cx + 4},5 ${cx},18`} fill="#FFF5EA" opacity={0.65} />
        </Svg>
      </Animated.View>

      {/* Capa 4: hub pulse glow */}
      {phase === 'spinning' && (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              left: cx - (hubR + 8),
              top: cy - (hubR + 8),
              width: (hubR + 8) * 2,
              height: (hubR + 8) * 2,
              borderRadius: hubR + 8,
              backgroundColor: Colors.emberMuted,
              opacity: 0.28,
            },
            hubGlowStyle,
          ]}
        />
      )}

      {/* Capa 5: luces chase */}
      <WheelChaseRing cx={cx} cy={cy} orbitR={r + 8} size={size} phase={phase} rarity={resultRarity} />
    </View>
  );
};

export default MobileWheel;
