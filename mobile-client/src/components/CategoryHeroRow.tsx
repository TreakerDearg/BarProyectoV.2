// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — CategoryHeroRow (v4: Nocturne Obsidian & Liquid Amber)
// Fila horizontal de pills de categorías + acceso a Ruleta.
// Detección semántica de categorías con Lucide icons (Martini, Wine, Utensils, etc.)
// ─────────────────────────────────────────────────────────────────────────────

import React, { useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from 'react-native';
import {
  RotateCw,
  Wine,
  GlassWater,
  FlaskConical,
  Star,
  LayoutGrid,
  Coffee,
  Utensils,
  Martini,
  Sparkles,
} from 'lucide-react-native';

import { Colors, NocturneColors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { Spacing, Radius } from '../theme/spacing';

// ── Icono por categoría (detección semántica sin fallbacks rotos) ─────────────
function getCategoryIcon(name: string, color: string, size = 22) {
  const key = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  if (key.includes('vino') || key.includes('wine')) {
    return <Wine size={size} color={color} />;
  }
  if (key.includes('cerveza') || key.includes('beer')) {
    return <GlassWater size={size} color={color} />;
  }
  if (
    key.includes('cocktail') ||
    key.includes('coctel') ||
    key.includes('clasica') ||
    key.includes('autor') ||
    key.includes('trago')
  ) {
    return <Martini size={size} color={color} />;
  }
  if (key.includes('shot')) {
    return <FlaskConical size={size} color={color} />;
  }
  if (key.includes('general') || key.includes('destacado') || key.includes('promo')) {
    return <Star size={size} color={color} />;
  }
  if (key.includes('todo') || key.includes('all')) {
    return <LayoutGrid size={size} color={color} />;
  }
  if (
    key.includes('sin alcohol') ||
    key.includes('mocktail') ||
    key.includes('bebida') ||
    key.includes('gaseosa') ||
    key.includes('agua')
  ) {
    return <GlassWater size={size} color={color} />;
  }
  if (
    key.includes('comida') ||
    key.includes('food') ||
    key.includes('plato') ||
    key.includes('tapa') ||
    key.includes('picada') ||
    key.includes('snack')
  ) {
    return <Utensils size={size} color={color} />;
  }
  if (key.includes('postre') || key.includes('dulce') || key.includes('torta')) {
    return <Sparkles size={size} color={color} />;
  }
  if (key.includes('cafe') || key.includes('infusion') || key.includes('te')) {
    return <Coffee size={size} color={color} />;
  }

  return <Martini size={size} color={color} />;
}

// ── Props ─────────────────────────────────────────────────────────────────────
interface CategoryHeroRowProps {
  categories:     Array<{ id: string; name: string }>;
  activeCategory: string;
  onSelect:       (id: string) => void;
  onRuletaPress:  () => void;
}

// ── Single pill ───────────────────────────────────────────────────────────────
function CategoryPill({
  category,
  isActive,
  onPress,
}: {
  category: { id: string; name: string };
  isActive: boolean;
  onPress:  () => void;
}) {
  const scaleAnim = useRef(new Animated.Value(isActive ? 1.05 : 1)).current;

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.95, duration: 80, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1.05, friction: 6, useNativeDriver: true }),
    ]).start();
    onPress();
  };

  React.useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue:         isActive ? 1.05 : 1,
      friction:        6,
      useNativeDriver: true,
    }).start();
  }, [isActive]);

  const iconColor = isActive ? Colors.primary : NocturneColors.onSurfaceVariant;

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel={`Ver categoría ${category.name}`}
        accessibilityState={{ selected: isActive }}
        activeOpacity={0.8}
        style={[
          styles.pill,
          isActive ? styles.pillActive : styles.pillInactive,
        ]}
      >
        <View style={[styles.iconWrap, isActive && styles.iconWrapActive]}>
          {getCategoryIcon(category.name, iconColor, 22)}
        </View>
        <Text
          style={[styles.pillLabel, isActive && styles.pillLabelActive]}
          numberOfLines={2}
        >
          {category.name}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ── Ruleta pill ───────────────────────────────────────────────────────────────
function RuletaPill({ onPress }: { onPress: () => void }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Abrir ruleta de cócteles"
      activeOpacity={0.8}
      style={[styles.pill, styles.ruletaPill]}
    >
      <View style={[styles.iconWrap, styles.ruletaIconWrap]}>
        <RotateCw size={20} color={Colors.primary} />
      </View>
      <Text style={[styles.pillLabel, styles.ruletaLabel]}>Ruleta</Text>
    </TouchableOpacity>
  );
}

// ── CategoryHeroRow ───────────────────────────────────────────────────────────
export function CategoryHeroRow({
  categories,
  activeCategory,
  onSelect,
  onRuletaPress,
}: CategoryHeroRowProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
    >
      {categories.map((cat) => (
        <CategoryPill
          key={cat.id}
          category={cat}
          isActive={activeCategory === cat.id}
          onPress={() => onSelect(cat.id)}
        />
      ))}
      <RuletaPill onPress={onRuletaPress} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap:               Spacing.sm,
    paddingHorizontal: Spacing.gutter,
    paddingVertical:   Spacing.xs,
  },
  pill: {
    width:             78,
    height:            82,
    borderRadius:      20,
    justifyContent:    'center',
    alignItems:        'center',
    paddingHorizontal: 4,
    paddingVertical:   6,
    borderWidth:       1,
  },
  pillInactive: {
    backgroundColor: NocturneColors.surfaceContainerLow,
    borderColor:     NocturneColors.borderSubtle,
  },
  pillActive: {
    backgroundColor: NocturneColors.surfaceContainerHigh,
    borderColor:     Colors.primary,
    shadowColor:     Colors.primary,
    shadowOffset:    { width: 0, height: 3 },
    shadowOpacity:   0.35,
    shadowRadius:    8,
    elevation:       4,
  },
  iconWrap: {
    width:           38,
    height:          38,
    borderRadius:    19,
    justifyContent:  'center',
    alignItems:      'center',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    marginBottom:    4,
  },
  iconWrapActive: {
    backgroundColor: NocturneColors.emberMuted,
  },
  pillLabel: {
    ...Typography.labelSm,
    color:         NocturneColors.onSurfaceVariant,
    textTransform: 'none' as const,
    fontSize:      10,
    lineHeight:    12,
    letterSpacing: 0,
    textAlign:     'center',
  },
  pillLabelActive: {
    color:      Colors.primary,
    fontWeight: '700',
  },
  ruletaPill: {
    backgroundColor: NocturneColors.surfaceContainerLow,
    borderColor:     Colors.emberBorder,
    borderWidth:     1,
  },
  ruletaIconWrap: {
    backgroundColor: NocturneColors.emberMuted,
  },
  ruletaLabel: {
    color:      Colors.primary,
    fontWeight: '600',
  },
});

export default CategoryHeroRow;
