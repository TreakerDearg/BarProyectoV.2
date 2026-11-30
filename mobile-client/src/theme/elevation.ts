// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — Elevation System: NOCTURNE OBSIDIAN & LIQUID AMBER (v4)
// Jerarquía visual por superposición tonal + resplandores ambarinos difusos.
// ─────────────────────────────────────────────────────────────────────────────

import type { ViewStyle } from 'react-native';

export const Elevation = {
  /** Level 0 — Canvas base. Sin sombra */
  none: {
    shadowColor:   'transparent',
    shadowOffset:  { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius:  0,
    elevation:     0,
  } satisfies ViewStyle,

  /** Level 1 — Cards. Borde 1px sutil, sombra ambiental profunda */
  card: {
    shadowColor:   '#000000',
    shadowOffset:  { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius:  8,
    elevation:     3,
  } satisfies ViewStyle,

  /** Level 2 — Sheets activos, tab bars, menús flotantes */
  sheet: {
    shadowColor:   '#000000',
    shadowOffset:  { width: 0, height: 8 },
    shadowOpacity: 0.65,
    shadowRadius:  24,
    elevation:     8,
  } satisfies ViewStyle,

  /** Level 3 — Modales y alertas emergentes */
  modal: {
    shadowColor:   '#000000',
    shadowOffset:  { width: 0, height: 16 },
    shadowOpacity: 0.85,
    shadowRadius:  36,
    elevation:     14,
  } satisfies ViewStyle,

  /** Liquid Amber Focal — Glow ambarino difuso para botones y badges primarios */
  emberCTA: {
    shadowColor:   '#FF7A3D',
    shadowOffset:  { width: 0, height: 6 },
    shadowOpacity: 0.38,
    shadowRadius:  18,
    elevation:     10,
  } satisfies ViewStyle,

  /** @deprecated Usar `emberCTA` */
  goldCTA: {
    shadowColor:   '#FF7A3D',
    shadowOffset:  { width: 0, height: 6 },
    shadowOpacity: 0.38,
    shadowRadius:  18,
    elevation:     10,
  } satisfies ViewStyle,
} as const;
