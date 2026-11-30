// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — Gradients: NOCTURNE OBSIDIAN & LIQUID AMBER (v4)
// Presets de color para expo-linear-gradient.
// ─────────────────────────────────────────────────────────────────────────────

import type { ColorValue } from 'react-native';

import { NocturneColors } from './colors';

/** Tupla de 2+ colores que acepta expo-linear-gradient */
export type GradientColors = readonly [ColorValue, ColorValue, ...ColorValue[]];

// ── Direcciones listas para esparcir en props ────────────────────────────────

export const Direction = {
  vertical:   { start: { x: 0.5, y: 0 }, end: { x: 0.5, y: 1 } },
  horizontal: { start: { x: 0, y: 0 },   end: { x: 1, y: 0 } },
  diagonal:   { start: { x: 0, y: 0 },   end: { x: 1, y: 1 } },
  diagonalReverse: { start: { x: 1, y: 0 }, end: { x: 0, y: 1 } },
} as const;

// ── Presets ──────────────────────────────────────────────────────────────────

export const Gradients = {
  /** Oscurece la parte inferior de héroes (imagen full-bleed → canvas) */
  heroOverlay: {
    colors:    ['transparent', NocturneColors.background] as GradientColors,
    locations: [0.40, 1] as readonly [number, number],
    ...Direction.vertical,
  },
  /** Fill de CTAs primarios: Ámbar luminoso → coñac profundo */
  emberCTA: {
    colors: [NocturneColors.primary, NocturneColors.emberDeep] as GradientColors,
    ...Direction.vertical,
  },
  /** Gradiente horizontal para botones de acción vivos */
  liquidAmber: {
    colors: ['#FF9A62', '#FF7A3D', '#D44F18'] as GradientColors,
    ...Direction.horizontal,
  },
  /** Lavado nocturno para headers (canvas → transparente) */
  nightWash: {
    colors: [NocturneColors.background, 'transparent'] as GradientColors,
    ...Direction.vertical,
  },
  /** Brillo sutil de cristal ámbar para cards destacadas */
  cardSheen: {
    colors: [NocturneColors.emberGlow, 'transparent'] as GradientColors,
    ...Direction.diagonal,
  },
  /** Degradado para tarjeta de fidelidad VIP Champagne */
  vipGold: {
    colors: ['#F7DC98', '#E8C574', '#A87E2C'] as GradientColors,
    ...Direction.diagonal,
  },
  /** Degradado para tarjeta de fidelidad Bronce */
  bronzeCard: {
    colors: ['#E09663', '#D18451', '#7A4320'] as GradientColors,
    ...Direction.diagonal,
  },
  /** Degradado suave para superficies de cristal traslúcido */
  glassSurface: {
    colors: ['rgba(255, 255, 255, 0.07)', 'rgba(255, 255, 255, 0.02)'] as GradientColors,
    ...Direction.vertical,
  },
} as const;
