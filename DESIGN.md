# Design System - Obsidian Gold & Ops (Resto-Bar & Hotel)

## Visual Thesis and Dials
- **Mode:** Operate (hospitality operations console for Resto-Bar & Hotel reception).
- **Direction:** **Obsidian Gold & Ops** (based on the Obsidian palette `#A78BFA` / `#71717A` / `#34D399` / `#3F3F46` combined with hospitality gold `#F0B429` and operational green/orange/red semantics).
- **Dials:** `ENERGY 2 / RHYTHM 2 / MOTION 1`.
- **Default Lighting:** Obsidian Dark (`dark`) by default, with calibrated Day (`light`) toggle in the header.

## Color Tokens

### Modo Noche / Obsidian (`dark` - default)
- `--dash-bg`: `#09090B` (obsidian canvas)
- `--dash-surface`: `#121216` (cards, sidebar, header)
- `--dash-surface-elevated`: `#1B1B22` (controls, inputs, table hover)
- `--dash-surface-subtle`: `#0E0E12` (inset strips and progress tracks)
- `--dash-border`: `#27272A`
- `--dash-border-strong`: `#3F3F46`
- `--dash-text`: `#FAFAFA`
- `--dash-text-secondary`: `#D4D4D8`
- `--dash-text-muted`: `#A1A1AA`
- `--dash-accent`: `#A78BFA` (Obsidian Violet, hover `#C4B5FD`, `--dash-on-accent`: `#09090B`)
- `--dash-gold`: `#F0B429` (Hospitality Gold for revenue, VIP guests, top menu leader)
- `--dash-success`: `#34D399` (Emerald green for live status, clear stations, positive trends)
- `--dash-warning`: `#FB923C` (Warm orange for low stock, medium load, dietary alerts)
- `--dash-danger`: `#F87171` (Coral red for out-of-stock, saturated stations, critical alerts)

### Modo Día (`light` - optional)
- `--dash-bg`: `#F4F4F6`
- `--dash-surface`: `#FFFFFF`
- `--dash-surface-elevated`: `#F4F4F8`
- `--dash-surface-subtle`: `#ECECF1`
- `--dash-border`: `#E4E4E7`
- `--dash-border-strong`: `#D4D4D8`
- `--dash-text`: `#18181B`
- `--dash-text-secondary`: `#3F3F46`
- `--dash-text-muted`: `#71717A`
- `--dash-accent`: `#7C3AED` (`--dash-on-accent`: `#FFFFFF`)
- `--dash-gold`: `#B45309`
- `--dash-success`: `#059669`, `--dash-warning`: `#D97706`, `--dash-danger`: `#DC2626`

## Typography
- **Single Family:** `Geist` (fallback `Inter, system-ui, sans-serif`) across headlines, labels, body copy, and data tables, with `tabular-nums` on all numeric values.
