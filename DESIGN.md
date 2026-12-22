# Design System - Consola Resto-Bar & Hotel

## Visual Thesis and Dials
- **Mode:** Operate (hospitality operations console for Resto-Bar & Hotel reception).
- **Direction:** **Marfil & Azul Medianoche** (Boutique Hospitality + Contemporary Bar).
- **Dials:** `ENERGY 2 / RHYTHM 2 / MOTION 1`.
- **Dual Lighting Context:**
  - **Modo Día (`light`):** Designed for bright hotel reception lobbies, daytime dining rooms, and report reading without glare.
  - **Modo Noche (`dark`):** Designed for evening bar service, dim dining rooms, and kitchen stations without eye strain.

## Color Tokens

### Modo Día (`light`)
- `--dash-bg`: `#F4F6F9` (cool alabaster canvas)
- `--dash-surface`: `#FFFFFF` (cards, header, sidebar)
- `--dash-surface-elevated`: `#F8FAFC` (raised interactive controls and table headers)
- `--dash-surface-subtle`: `#EEF2F6` (inset strips and progress tracks)
- `--dash-border`: `#E2E8F0`
- `--dash-border-strong`: `#CBD5E1`
- `--dash-text`: `#0F172A` (~16:1 on `#FFFFFF`)
- `--dash-text-secondary`: `#475569` (~7.5:1 on `#FFFFFF`)
- `--dash-text-muted`: `#64748B` (~4.8:1 on `#FFFFFF`)
- `--dash-accent`: `#1D4ED8` (Sapphire Blue, hover `#1E40AF`, `--dash-on-accent`: `#FFFFFF`)
- `--dash-vip`: `#B45309` (`--dash-vip-tint`: `#FEF3C7`)
- `--dash-success`: `#059669`, `--dash-warning`: `#D97706`, `--dash-danger`: `#DC2626`, `--dash-info`: `#0284C7`

### Modo Noche (`dark`)
- `--dash-bg`: `#0B1120` (crisp midnight navy)
- `--dash-surface`: `#111827` (cards, header, sidebar)
- `--dash-surface-elevated`: `#1E293B` (controls and hover states)
- `--dash-surface-subtle`: `#0F172A` (inset strips and progress tracks)
- `--dash-border`: `#1F2937`
- `--dash-border-strong`: `#334155`
- `--dash-text`: `#F8FAFC` (~16.5:1 on `#111827`)
- `--dash-text-secondary`: `#CBD5E1` (~11:1 on `#111827`)
- `--dash-text-muted`: `#94A3B8` (~5.8:1 on `#111827`)
- `--dash-accent`: `#38BDF8` (Crisp Sky Blue, hover `#60A5FA`, `--dash-on-accent`: `#0B1120`)
- `--dash-vip`: `#FBBF24` (`--dash-vip-tint`: `rgba(251, 191, 36, 0.14)`)
- `--dash-success`: `#34D399`, `--dash-warning`: `#FBBF24`, `--dash-danger`: `#F87171`, `--dash-info`: `#38BDF8`

## Typography
- **UI & Data Family:** `Plus Jakarta Sans` (fallback `Inter, system-ui, sans-serif`) with `font-variant-numeric: tabular-nums` on all numeric figures.
- **Editorial Greeting Accent:** `Instrument Serif` reserved solely for the main shift greeting headline (`ShiftPulseBanner`).
- **Casing:** Sentence case across headings and labels.

## Surface & Interaction Rules
- Asymmetric hero composition (7/5 operational hero) instead of uniform 4-box strips.
- Single container layer per card; group inner items with whitespace and hairline dividers.
- Zero infinite pulsing dots, zero decorative glass blurs, zero left-edge colored bars.
- Accessible keyboard navigation, visible focus rings (`--dash-accent`), `44px` minimum mobile touch targets, and `prefers-reduced-motion` compliance.
