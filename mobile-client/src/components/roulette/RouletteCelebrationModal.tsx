// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — RouletteCelebrationModal
// Modal de celebración centrado que aparece DESPUÉS de que la ruleta frena en
// el segmento ganador y dispara la explosión de partículas.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Ticket,
  RotateCw,
  Martini,
  Sparkles,
  ChevronDown,
  X,
} from 'lucide-react-native';

import { Colors, NocturneColors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { Spacing, Radius } from '../../theme/spacing';
import { NButton } from '../shared/NButton';
import { RarityIcon, RARITY_LABEL } from '../shared/RarityIcon';
import type { RouletteDrinkDTO } from '../../types/api';

interface RouletteCelebrationModalProps {
  visible:            boolean;
  drink:              RouletteDrinkDTO | null;
  onSpinAgain:        () => void;
  onGenerateTicket:   () => void;
  onAddToCart:        () => void;
  onClose:            () => void;
  isGeneratingTicket: boolean;
  tableId:            string | null;
}

const RARITY_THEME = {
  COMMON: {
    border:    NocturneColors.emberBorder,
    glow:      '#FF7A3D',
    badgeBg:   'rgba(255, 122, 61, 0.14)',
    badgeText: Colors.primary,
    headline:  '¡TU CÓCTEL DE LA NOCHE!',
    titleCol:  Colors.onSurface,
  },
  RARE: {
    border:    Colors.info,
    glow:      '#5AB8E8',
    badgeBg:   NocturneColors.infoMuted,
    badgeText: Colors.info,
    headline:  '¡SELECCIÓN RARA DESBLOQUEADA!',
    titleCol:  '#9AD9FA',
  },
  EPIC: {
    border:    Colors.wine,
    glow:      '#C93B5B',
    badgeBg:   NocturneColors.wineMuted,
    badgeText: '#F48FA6',
    headline:  '¡PREMIO ÉPICO DE AUTOR!',
    titleCol:  '#FFD2DC',
  },
  LEGENDARY: {
    border:    NocturneColors.vipGold,
    glow:      '#E8C574',
    badgeBg:   NocturneColors.vipGoldMuted,
    badgeText: NocturneColors.vipGold,
    headline:  '¡JACKPOT LEGENDARIO!',
    titleCol:  NocturneColors.vipGold,
  },
} as const;

export const RouletteCelebrationModal: React.FC<RouletteCelebrationModalProps> = ({
  visible,
  drink,
  onSpinAgain,
  onGenerateTicket,
  onAddToCart,
  onClose,
  isGeneratingTicket,
  tableId,
}) => {
  const [recipeOpen, setRecipeOpen] = useState(false);

  const backdropOpacity = useSharedValue(0);
  const cardScale       = useSharedValue(0.82);
  const cardOpacity     = useSharedValue(0);
  const medalPulse      = useSharedValue(1);

  useEffect(() => {
    if (visible) {
      setRecipeOpen(false);
      backdropOpacity.value = withTiming(1, { duration: 240 });
      cardOpacity.value     = withTiming(1, { duration: 220 });
      cardScale.value       = withSpring(1, { damping: 14, stiffness: 170, mass: 0.9 });
      medalPulse.value      = withRepeat(
        withSequence(
          withTiming(1.09, { duration: 900, easing: Easing.inOut(Easing.ease) }),
          withTiming(1.0,  { duration: 900, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        true,
      );
    } else {
      backdropOpacity.value = 0;
      cardOpacity.value     = 0;
      cardScale.value       = 0.82;
      medalPulse.value      = 1;
    }
  }, [visible]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const cardStyle = useAnimatedStyle(() => ({
    opacity:   cardOpacity.value,
    transform: [{ scale: cardScale.value }],
  }));

  const medalStyle = useAnimatedStyle(() => ({
    transform: [{ scale: medalPulse.value }],
  }));

  if (!drink) return null;

  const theme = RARITY_THEME[(drink.rarity as keyof typeof RARITY_THEME) ?? 'COMMON']
    ?? RARITY_THEME.COMMON;

  const hasIngredients = Boolean(drink.recipe?.ingredients && drink.recipe.ingredients.length > 0);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]} />

        <Animated.View
          style={[
            styles.card,
            cardStyle,
            {
              borderColor: theme.border,
              shadowColor: theme.glow,
            },
          ]}
        >
          <LinearGradient
            colors={['#1B1622', '#110E15', '#0B090E']}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />

          {/* Botón cerrar discreto */}
          <TouchableOpacity
            onPress={onClose}
            style={styles.closeBtn}
            hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Cerrar modal de premio"
          >
            <X size={18} color={Colors.onSurfaceVariant} />
          </TouchableOpacity>

          {/* Medallón de celebración animado */}
          <Animated.View style={[styles.medalWrap, medalStyle, { borderColor: theme.border }]}>
            <LinearGradient
              colors={[theme.badgeBg, 'rgba(17, 14, 21, 0.9)']}
              style={StyleSheet.absoluteFill}
            />
            <Sparkles size={28} color={theme.badgeText} />
          </Animated.View>

          {/* Encabezado festivo + Rarity Badge */}
          <Text style={[styles.celebrationLabel, { color: theme.badgeText }]}>
            {theme.headline}
          </Text>

          <View style={[styles.rarityBadge, { backgroundColor: theme.badgeBg, borderColor: theme.border }]}>
            <RarityIcon rarity={drink.rarity} size={13} color={theme.badgeText} />
            <Text style={[styles.rarityText, { color: theme.badgeText }]}>
              {RARITY_LABEL[drink.rarity as keyof typeof RARITY_LABEL] ?? drink.rarity}
            </Text>
          </View>

          {/* Nombre del trago */}
          <Text style={[styles.drinkName, { color: theme.titleCol }]} numberOfLines={2}>
            {drink.name}
          </Text>

          {drink.recipe?.method ? (
            <Text style={styles.drinkMethod} numberOfLines={3}>
              {drink.recipe.method}
            </Text>
          ) : null}

          {/* Receta opcional compacta */}
          {hasIngredients && (
            <View style={styles.recipeSection}>
              <TouchableOpacity
                style={styles.recipeToggle}
                onPress={() => setRecipeOpen((v) => !v)}
                activeOpacity={0.75}
              >
                <Text style={styles.recipeToggleText}>
                  {recipeOpen ? 'Ocultar receta' : 'Ver ingredientes del trago'}
                </Text>
                <ChevronDown
                  size={16}
                  color={Colors.onSurfaceVariant}
                  style={{ transform: [{ rotate: recipeOpen ? '180deg' : '0deg' }] }}
                />
              </TouchableOpacity>

              {recipeOpen && (
                <ScrollView style={styles.recipeList} nestedScrollEnabled>
                  {drink.recipe!.ingredients!.map((ing, i) => (
                    <Text key={i} style={styles.ingredientText}>
                      • {ing.name} — {ing.quantity} {ing.unit}
                    </Text>
                  ))}
                </ScrollView>
              )}
            </View>
          )}

          {/* Botones de acción */}
          <View style={styles.actionsCol}>
            <NButton
              label="Canjear en Barra"
              icon={<Ticket size={18} color={Colors.onPrimary} />}
              onPress={onGenerateTicket}
              loading={isGeneratingTicket}
              fullWidth
              size="lg"
            />

            <NButton
              label="Volver a girar"
              icon={<RotateCw size={17} color={Colors.primary} />}
              onPress={onSpinAgain}
              variant="ghost"
              fullWidth
              size="md"
            />

            {tableId && (
              <TouchableOpacity
                style={styles.tableBtn}
                onPress={onAddToCart}
                activeOpacity={0.8}
              >
                <Martini size={15} color={NocturneColors.vipGold} />
                <Text style={styles.tableBtnText}>Agregar directo a mi mesa</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex:              1,
    justifyContent:    'center',
    alignItems:        'center',
    paddingHorizontal: Spacing.gutter,
  },
  backdrop: {
    backgroundColor: 'rgba(6, 5, 8, 0.80)',
  },
  card: {
    width:             '100%',
    maxWidth:          380,
    borderRadius:      Radius.xxl,
    borderWidth:       1.5,
    overflow:          'hidden',
    paddingHorizontal: Spacing.lg,
    paddingTop:        Spacing.xl,
    paddingBottom:     Spacing.lg,
    alignItems:        'center',
    shadowOffset:      { width: 0, height: 10 },
    shadowOpacity:     0.45,
    shadowRadius:      24,
    elevation:         18,
  },
  closeBtn: {
    position:        'absolute',
    top:             Spacing.md,
    right:           Spacing.md,
    width:           32,
    height:          32,
    borderRadius:    16,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    justifyContent:  'center',
    alignItems:      'center',
    zIndex:          2,
  },
  medalWrap: {
    width:          64,
    height:         64,
    borderRadius:   32,
    borderWidth:    1.5,
    overflow:       'hidden',
    justifyContent: 'center',
    alignItems:     'center',
    marginBottom:   Spacing.smMd,
  },
  celebrationLabel: {
    ...Typography.labelSm,
    fontWeight:    '700',
    letterSpacing: 1.2,
    textAlign:     'center',
    marginBottom:  Spacing.xs,
  },
  rarityBadge: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               6,
    borderRadius:      Radius.full,
    borderWidth:       1,
    paddingHorizontal: 12,
    paddingVertical:   4,
    marginBottom:      Spacing.smMd,
  },
  rarityText: {
    ...Typography.labelSm,
    fontWeight: '700',
  },
  drinkName: {
    ...Typography.displaySm,
    textAlign:    'center',
    marginBottom: Spacing.xs,
  },
  drinkMethod: {
    ...Typography.bodyMd,
    color:        Colors.onSurfaceVariant,
    textAlign:    'center',
    marginBottom: Spacing.md,
  },
  recipeSection: {
    width:           '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius:    Radius.lg,
    borderWidth:     1,
    borderColor:     NocturneColors.borderSubtle,
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.xs,
    marginBottom:    Spacing.md,
  },
  recipeToggle: {
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'space-between',
    paddingVertical: 6,
  },
  recipeToggleText: {
    ...Typography.labelMd,
    color: Colors.onSurfaceVariant,
  },
  recipeList: {
    maxHeight: 110,
    marginTop: 4,
    paddingBottom: 6,
  },
  ingredientText: {
    ...Typography.bodySm,
    color:      Colors.onSurface,
    lineHeight: 20,
  },
  actionsCol: {
    width: '100%',
    gap:   Spacing.sm,
  },
  tableBtn: {
    flexDirection:   'row',
    alignItems:      'center',
    justifyContent:  'center',
    gap:             6,
    paddingVertical: 9,
    borderRadius:    Radius.full,
    backgroundColor: 'rgba(232, 197, 116, 0.12)',
    borderWidth:     1,
    borderColor:     'rgba(232, 197, 116, 0.28)',
    marginTop:       2,
  },
  tableBtnText: {
    ...Typography.labelMd,
    color:      NocturneColors.vipGold,
    fontWeight: '600',
  },
});

export default RouletteCelebrationModal;
