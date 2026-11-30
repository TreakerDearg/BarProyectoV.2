// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — CartUpsellSection (v4: Nocturne Obsidian & Liquid Amber)
// Carrusel horizontal de cócteles recomendados para sumar a la comanda.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { Martini } from 'lucide-react-native';

import { Colors, NocturneColors } from '../../../theme/colors';
import { Typography } from '../../../theme/typography';
import { Spacing, Radius } from '../../../theme/spacing';
import type { ProductPublicDTO } from '../../../types/api';

interface CartUpsellSectionProps {
  products:    ProductPublicDTO[];
  onAddToCart: (product: ProductPublicDTO) => void;
}

function fmtPrice(n: number) {
  return `$${n.toLocaleString('es-AR')}`;
}

export function CartUpsellSection({ products, onAddToCart }: CartUpsellSectionProps) {
  if (products.length === 0) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>De la barra para acompañar</Text>
      <FlatList
        data={products}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(p) => p.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <View style={styles.card}>
            {item.image ? (
              <ExpoImage
                source={{ uri: item.image }}
                style={styles.image}
                contentFit="cover"
                cachePolicy="memory-disk"
                transition={150}
              />
            ) : (
              <View style={[styles.image, styles.imageFallback]}>
                <Martini size={24} color={NocturneColors.outline} />
              </View>
            )}
            <View style={styles.infoWrap}>
              <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
              <Text style={styles.price}>{fmtPrice(item.dynamicPrice ?? item.price)}</Text>
            </View>
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => onAddToCart(item)}
              activeOpacity={0.8}
              accessibilityLabel={`Agregar ${item.name} a la comanda`}
            >
              <Text style={styles.addBtnText}>+ Agregar</Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap:            Spacing.sm,
    marginVertical: Spacing.xs,
  },
  title: {
    ...Typography.titleMd,
    color:         NocturneColors.onSurface,
    fontWeight:    '600',
    letterSpacing: 0.1,
  },
  listContent: {
    gap: Spacing.sm,
  },
  card: {
    width:           140,
    backgroundColor: NocturneColors.surfaceContainer,
    borderRadius:    Radius.lg,
    padding:         Spacing.sm,
    borderWidth:     1,
    borderColor:     NocturneColors.borderSubtle,
    gap:             6,
  },
  image: {
    width:        '100%',
    height:       85,
    borderRadius: Radius.md,
  },
  imageFallback: {
    backgroundColor: NocturneColors.surfaceContainerLow,
    justifyContent:  'center',
    alignItems:      'center',
  },
  infoWrap: {
    gap: 2,
  },
  name: {
    ...Typography.bodySm,
    color:      NocturneColors.onSurface,
    fontWeight: '600',
  },
  price: {
    ...Typography.labelMd,
    color: Colors.primary,
  },
  addBtn: {
    backgroundColor: NocturneColors.emberMuted,
    paddingVertical: 6,
    borderRadius:    Radius.sm,
    alignItems:      'center',
    borderWidth:     1,
    borderColor:     Colors.emberBorder,
  },
  addBtnText: {
    ...Typography.labelSm,
    color:      Colors.primary,
    fontWeight: '700',
  },
});

export default React.memo(CartUpsellSection);
