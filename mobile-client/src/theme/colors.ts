// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — Design System: NOCTURNE OBSIDIAN & LIQUID AMBER (v4)
// Fuente de verdad de colores para el mobile client.
// Obsidiana OLED profunda + Ámbar líquido (ron/coñac) + Vino terciopelo + Oro Champaña.
// Mantiene 100% de compatibilidad hacia atrás con aliases existentes.
// ─────────────────────────────────────────────────────────────────────────────

// ── NOCTURNE OBSIDIAN & LIQUID AMBER — Palette Roles ─────────────────────────

export const NocturneColors = {
  // Backgrounds (Obsidiana OLED y gradaciones de cristal)
  background:                '#0C0A0E',  // canvas nocturno
  backgroundBase:            '#070608',  // canvas nivel 0 (OLED black)
  surfaceDim:                '#0C0A0E',
  surfaceBright:             '#2E2736',
  surfaceContainerLowest:    '#070608',
  surfaceContainerLow:       '#131017',  // barras de navegación / headers
  surfaceContainer:          '#1A1622',  // cards base
  surfaceContainerHigh:      '#231E2C',  // cards elevadas / sub-contenedores
  surfaceContainerHighest:   '#2E273A',  // hover / pressed

  // On-surface text (crema marfil refinado de alta legibilidad)
  onSurface:                 '#FBF7F2',  // texto primario
  onSurfaceVariant:          '#C8BEB3',  // texto secundario / tabs inactivos
  inverseSurface:            '#FBF7F2',
  inverseOnSurface:          '#1A1622',

  // Borders / Outlines (bordes finos de cristal)
  outline:                   '#756A80',
  outlineVariant:            '#362E40',

  // Primary — Liquid Amber (ámbar líquido / fuego coñac)
  primary:                   '#FF7A3D',  // tab activo, acción principal
  onPrimary:                 '#240B00',
  primaryContainer:          '#D95620',  // botones CTA, acentos vibrantes
  onPrimaryContainer:        '#FFEAE0',
  inversePrimary:            '#BF4312',
  surfaceTint:               '#FF7A3D',

  // Secondary — Velvet Wine (vino aterciopelado para detalles de autor y ruleta)
  secondary:                 '#9E2D48',
  onSecondary:               '#FFE2E8',
  secondaryContainer:        '#5C1425',
  onSecondaryContainer:      '#FFD4DC',

  // Tertiary — Champagne Gold (oro champaña satinado para VIP, sellos y membresías)
  tertiary:                  '#E8C574',
  onTertiary:                '#3A2D00',
  tertiaryContainer:         '#C79F43',
  onTertiaryContainer:       '#FFF0C4',

  // Error
  error:                     '#FF6B6B',
  onError:                   '#5C000B',
  errorContainer:            '#821924',
  onErrorContainer:          '#FFDAD9',

  // Fixed variants (tonos ámbar luminosos)
  primaryFixed:              '#FFD5C0',
  primaryFixedDim:           '#FFA475',
  onPrimaryFixed:            '#331102',
  onPrimaryFixedVariant:     '#662408',

  // Semantic
  success:                   '#35D085',
  successMuted:              'rgba(53, 208, 133, 0.15)',
  warning:                   '#FFAE33',
  warningMuted:              'rgba(255, 174, 51, 0.15)',
  info:                      '#4BB9F3',
  infoMuted:                 'rgba(75, 185, 243, 0.14)',

  // Bordes suaves de cristal (eliminan literales rgba en componentes)
  borderSubtle:              'rgba(255, 255, 255, 0.08)',
  borderLight:               'rgba(255, 255, 255, 0.14)',
  successBorder:             'rgba(53, 208, 133, 0.32)',
  warningBorder:             'rgba(255, 174, 51, 0.32)',
  errorBorder:               'rgba(255, 107, 107, 0.32)',
  infoBorder:                'rgba(75, 185, 243, 0.32)',

  // Liquid Amber Glow family
  emberGlow:                 'rgba(255, 122, 61, 0.28)',
  emberGlowStrong:           'rgba(255, 122, 61, 0.44)',
  emberBorder:               'rgba(255, 122, 61, 0.34)',
  emberMuted:                'rgba(255, 122, 61, 0.12)',
  emberSubtle:               'rgba(255, 122, 61, 0.06)',
  emberDeep:                 '#D44F18',

  // Wine tints (ruleta, detalles profundos)
  wineMuted:                 'rgba(158, 45, 72, 0.16)',
  wineGlow:                  'rgba(158, 45, 72, 0.28)',

  // VIP Gold / Champagne
  vipGold:                   '#E8C574',
  vipGoldDark:               '#C79F43',
  vipGoldGlow:               'rgba(232, 197, 116, 0.28)',
  vipGoldGlowStrong:         'rgba(199, 159, 67, 0.40)',
  vipGoldBorder:             'rgba(232, 197, 116, 0.32)',
  vipGoldMuted:              'rgba(232, 197, 116, 0.14)',
  vipGoldSubtle:             'rgba(232, 197, 116, 0.06)',

  // Escalera de fidelidad metálica pulida
  fidelityBronze:            '#D18451',  // cobre bruñido / bronce
  fidelitySilver:            '#B8BAC0',  // plata satinada
  fidelityPlatinum:          '#45C5F8',  // platino luminoso

  // Alias históricos
  goldGlow:                  'rgba(255, 122, 61, 0.28)',
  goldGlowStrong:            'rgba(255, 122, 61, 0.44)',
  goldBorder:                'rgba(255, 122, 61, 0.34)',
  goldMuted:                 'rgba(255, 122, 61, 0.12)',
  errorMuted:                'rgba(255, 107, 107, 0.15)',

  // Tokens de superficie flotante
  surfaceElevated:           '#1E1A26',
  goldSubtle:                'rgba(255, 122, 61, 0.06)',
  cardBorderActive:          'rgba(255, 122, 61, 0.38)',
  overlayDark:               'rgba(7, 6, 8, 0.88)',
  badgeRed:                  '#FF6B6B',
  casinoBackground:          '#070608',
  casinoPurple:              'rgba(158, 45, 72, 0.12)',
  casinoGold:                'rgba(255, 122, 61, 0.16)',
};

// ── Aliases de compatibilidad ─────────────────────────────────────────────────
export const Colors = {
  // ── Backgrounds ──────────────────────────────────────────────
  background:         NocturneColors.background,              // #0C0A0E
  card:               NocturneColors.surfaceContainer,        // #1A1622
  cardSecondary:      NocturneColors.surfaceContainerHigh,    // #231E2C
  cardHover:          NocturneColors.surfaceContainerHighest, // #2E273A
  border:             NocturneColors.outlineVariant,          // #362E40
  borderLight:        NocturneColors.borderLight,             // rgba(255,255,255,0.14)

  // ── Primary / Liquid Amber ───────────────────────────────────
  primary:            NocturneColors.primary,                 // #FF7A3D
  primaryDark:        NocturneColors.primaryContainer,        // #D95620
  primaryLight:       NocturneColors.primaryFixed,            // #FFD5C0
  primaryMuted:       NocturneColors.emberMuted,

  // ── Deal badges ──────────────────────────────────────────────
  dealRed:            NocturneColors.errorContainer,          // #821924
  dealRedMuted:       NocturneColors.errorMuted,
  dealGreen:          NocturneColors.success,                 // #35D085
  dealGreenMuted:     NocturneColors.successMuted,

  // ── Tipografía ────────────────────────────────────────────────
  textPrimary:        NocturneColors.onSurface,               // #FBF7F2
  textSecondary:      NocturneColors.onSurfaceVariant,        // #C8BEB3
  textMuted:          NocturneColors.outline,                 // #756A80
  textInverse:        NocturneColors.onPrimary,               // #240B00

  // ── Status del pedido ─────────────────────────────────────────
  statusReceived:     NocturneColors.info,                    // #4BB9F3
  statusPreparing:    NocturneColors.warning,                 // #FFAE33
  statusReady:        NocturneColors.success,                 // #35D085
  statusCompleted:    NocturneColors.outline,                 // #756A80
  statusCancelled:    NocturneColors.error,                   // #FF6B6B

  // ── Champagne Gold ────────────────────────────────────────────
  gold:               NocturneColors.vipGold,                 // #E8C574
  goldDark:           NocturneColors.vipGoldDark,             // #C79F43
  goldGlow:           NocturneColors.emberGlow,
  goldBorder:         NocturneColors.emberBorder,
  goldMuted:          NocturneColors.emberMuted,

  surfaceContainerLow:    NocturneColors.surfaceContainerLow,
  surfaceContainer:       NocturneColors.surfaceContainer,
  surfaceContainerHigh:   NocturneColors.surfaceContainerHigh,
  surfaceContainerHighest: NocturneColors.surfaceContainerHighest,
  onSurface:          NocturneColors.onSurface,
  onSurfaceVariant:   NocturneColors.onSurfaceVariant,
  onPrimary:          NocturneColors.onPrimary,
  primaryContainer:   NocturneColors.primaryContainer,
  outline:            NocturneColors.outline,
  outlineVariant:     NocturneColors.outlineVariant,
  error:              NocturneColors.error,
  errorContainer:     NocturneColors.errorContainer,
  success:            NocturneColors.success,
  warning:            NocturneColors.warning,
  info:               NocturneColors.info,

  surfaceElevated:    NocturneColors.surfaceElevated,
  goldSubtle:         NocturneColors.emberSubtle,
  cardBorderActive:   NocturneColors.emberGlowStrong,
  overlayDark:        NocturneColors.overlayDark,
  badgeRed:           NocturneColors.badgeRed,
  casinoBackground:   NocturneColors.casinoBackground,
  casinoPurple:       NocturneColors.casinoPurple,
  casinoGold:         NocturneColors.casinoGold,
  infoMuted:          NocturneColors.infoMuted,

  // Liquid Amber & Wine & Gold
  ember:              NocturneColors.primary,                 // #FF7A3D
  emberDark:          NocturneColors.primaryContainer,        // #D95620
  emberDeep:          NocturneColors.emberDeep,               // #D44F18
  emberGlow:          NocturneColors.emberGlow,
  emberBorder:        NocturneColors.emberBorder,
  emberMuted:         NocturneColors.emberMuted,
  wine:               NocturneColors.secondary,               // #9E2D48
  wineDeep:           NocturneColors.secondaryContainer,      // #5C1425
  wineMuted:          NocturneColors.wineMuted,
  wineGlow:           NocturneColors.wineGlow,
  vipGold:            NocturneColors.vipGold,                 // #E8C574
  vipGoldDark:        NocturneColors.vipGoldDark,             // #C79F43
  vipGoldGlow:        NocturneColors.vipGoldGlow,
  vipGoldBorder:      NocturneColors.vipGoldBorder,
  vipGoldMuted:       NocturneColors.vipGoldMuted,
};
