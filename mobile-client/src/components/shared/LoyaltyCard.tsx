// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — LoyaltyCard (v4: Nocturne Obsidian & Liquid Amber)
// Card de fidelidad estilo pase metálico (Bronze/Silver/Gold/Platinum),
// con degradados lustrosos, barra de progreso y micro-iconos de prestigio.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Award, Medal, Trophy, Gem } from 'lucide-react-native';

import { Colors, NocturneColors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { Spacing, Radius } from '../../theme/spacing';
import { useReducedMotion } from '../../hooks/useReducedMotion';

// ── Tipos ─────────────────────────────────────────────────────────────────────
type Level = 'Bronze' | 'Silver' | 'Gold' | 'Platinum';

export interface LevelConfig {
  label:     Level;
  color:     string;
  gradient:  readonly [string, string];
  borderColor: string;
  min:       number;
  max:       number | null;
}

const LEVELS: LevelConfig[] = [
  {
    label:       'Bronze',
    color:       NocturneColors.fidelityBronze,
    gradient:    ['#26150D', '#140B07'],
    borderColor: 'rgba(209, 132, 81, 0.45)',
    min:         0,
    max:         499,
  },
  {
    label:       'Silver',
    color:       NocturneColors.fidelitySilver,
    gradient:    ['#24262D', '#141519'],
    borderColor: 'rgba(184, 186, 192, 0.45)',
    min:         500,
    max:         1999,
  },
  {
    label:       'Gold',
    color:       NocturneColors.vipGold,
    gradient:    ['#2D230B', '#161105'],
    borderColor: 'rgba(232, 197, 116, 0.50)',
    min:         2000,
    max:         4999,
  },
  {
    label:       'Platinum',
    color:       NocturneColors.fidelityPlatinum,
    gradient:    ['#0F2532', '#08141C'],
    borderColor: 'rgba(69, 197, 248, 0.50)',
    min:         5000,
    max:         null,
  },
];

function LevelIcon({ level, size = 20 }: { level: Level; size?: number }) {
  const cfg = LEVELS.find((l) => l.label === level);
  const color = cfg?.color ?? Colors.primary;
  switch (level) {
    case 'Bronze':   return <Award  size={size} color={color} />;
    case 'Silver':   return <Medal  size={size} color={color} />;
    case 'Gold':     return <Trophy size={size} color={color} />;
    case 'Platinum': return <Gem    size={size} color={color} />;
  }
}

export function getLevel(balance: number): LevelConfig {
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (balance >= LEVELS[i].min) return LEVELS[i];
  }
  return LEVELS[0];
}

function getLevelProgress(balance: number, level: LevelConfig): number {
  if (level.max === null) return 1;
  const range    = level.max - level.min + 1;
  const progress = (balance - level.min) / range;
  return Math.max(0, Math.min(1, progress));
}

interface LoyaltyCardProps {
  balance:     number;
  totalEarned: number;
  userId:      string;
}

export function LoyaltyCard({ balance, totalEarned, userId }: LoyaltyCardProps) {
  const level    = getLevel(balance);
  const progress = getLevelProgress(balance, level);

  const progressAnim = useRef(new Animated.Value(0)).current;
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion) {
      progressAnim.setValue(progress);
      return;
    }
    Animated.timing(progressAnim, {
      toValue:         progress,
      duration:        800,
      useNativeDriver: false,
    }).start();
  }, [progress, reduceMotion, progressAnim]);

  const nextLevel    = LEVELS.find((l) => l.min > balance);
  const pointsToNext = nextLevel ? nextLevel.min - balance : 0;
  const last4        = userId.slice(-4).toUpperCase();

  return (
    <View style={[styles.card, { borderColor: level.borderColor }]}>
      <LinearGradient
        colors={level.gradient as any}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Brillo reflectivo decorativo */}
      <View style={[styles.sheen, { backgroundColor: `${level.color}12` }]} />

      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Text style={styles.cardLabel}>NEBULA REWARDS CLUB</Text>
          <View style={styles.levelNameRow}>
            <LevelIcon level={level.label} size={18} />
            <Text style={[styles.levelName, { color: level.color }]}>
              {level.label}
            </Text>
          </View>
        </View>
        <View style={[styles.levelBadge, { borderColor: `${level.color}55` }]}>
          <LevelIcon level={level.label} size={13} />
          <Text style={[styles.levelBadgeText, { color: level.color }]}>
            {level.label.toUpperCase()}
          </Text>
        </View>
      </View>

      {/* Balance */}
      <View style={styles.balanceRow}>
        <Text style={styles.balanceNumber}>{balance.toLocaleString('es-AR')}</Text>
        <Text style={styles.balanceUnit}>pts</Text>
      </View>
      <Text style={styles.totalEarned}>
        {totalEarned.toLocaleString('es-AR')} puntos acumulados en total
      </Text>

      {/* Barra de progreso */}
      <View style={styles.progressSection}>
        <View style={styles.progressTrack}>
          <Animated.View
            style={[
              styles.progressBar,
              {
                width: progressAnim.interpolate({
                  inputRange:  [0, 1],
                  outputRange: ['0%', '100%'],
                }),
                backgroundColor: level.color,
              },
            ]}
          />
        </View>
        {nextLevel ? (
          <Text style={styles.progressLabel}>
            {pointsToNext.toLocaleString('es-AR')} pts para alcanzar {nextLevel.label}
          </Text>
        ) : (
          <Text style={styles.progressLabel}>Nivel máximo de beneficios</Text>
        )}
      </View>

      {/* Número de tarjeta digital */}
      <View style={styles.cardNumberRow}>
        <Text style={styles.cardNumber}>{'•••• •••• ' + last4}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width:           '100%',
    borderRadius:    Radius.xxl,
    overflow:        'hidden',
    padding:         Spacing.lg,
    gap:             Spacing.sm,
    borderWidth:     1,
    position:        'relative',
    shadowColor:     '#000000',
    shadowOffset:    { width: 0, height: 6 },
    shadowOpacity:   0.6,
    shadowRadius:    14,
    elevation:       8,
  },
  sheen: {
    position:        'absolute',
    top:             -40,
    right:           -40,
    width:           200,
    height:          200,
    borderRadius:    100,
  },
  headerRow: {
    flexDirection:  'row',
    justifyContent: 'space-between',
    alignItems:     'flex-start',
  },
  headerLeft: {
    gap: 3,
  },
  cardLabel: {
    ...Typography.labelSm,
    color:         NocturneColors.onSurfaceVariant,
    letterSpacing: 1.2,
    fontSize:      9,
  },
  levelNameRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           6,
  },
  levelName: {
    ...Typography.titleMd,
    fontWeight: '700',
  },
  levelBadge: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               5,
    paddingHorizontal: 8,
    paddingVertical:   3,
    borderRadius:      Radius.full,
    borderWidth:       1,
    backgroundColor:   'rgba(0, 0, 0, 0.35)',
  },
  levelBadgeText: {
    ...Typography.labelSm,
    fontSize: 9,
    fontWeight: '700',
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems:    'baseline',
    gap:           6,
    marginTop:     4,
  },
  balanceNumber: {
    ...Typography.priceLg,
    fontSize:   34,
    color:      NocturneColors.onSurface,
    fontWeight: '700',
  },
  balanceUnit: {
    ...Typography.headlineSm,
    color: NocturneColors.onSurfaceVariant,
  },
  totalEarned: {
    ...Typography.bodySm,
    color: NocturneColors.onSurfaceVariant,
    fontSize: 11,
  },
  progressSection: {
    gap: Spacing.xs,
    marginTop: 4,
  },
  progressTrack: {
    height:          5,
    borderRadius:    3,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    overflow:        'hidden',
  },
  progressBar: {
    height:       '100%',
    borderRadius: 3,
  },
  progressLabel: {
    ...Typography.bodySm,
    color:    NocturneColors.onSurfaceVariant,
    fontSize: 11,
  },
  cardNumberRow: {
    alignItems: 'flex-end',
    marginTop:  2,
  },
  cardNumber: {
    ...Typography.labelMd,
    color:         NocturneColors.outline,
    letterSpacing: 2,
    fontSize:      11,
  },
});

export default LoyaltyCard;
