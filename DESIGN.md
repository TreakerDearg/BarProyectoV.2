# Design System - Bartender Control Console

## Visual Thesis and Dials
- **Mode:** Operate (hospitality shift and business console).
- **Dials:** `ENERGY 1 / RHYTHM 2 / MOTION 1`.
- **Physical Scene:** Viewed on a bar POS terminal or back-office laptop in low ambient light. Surfaces must feel tactile, matte, and calm without glare, neon glows, or frosted-glass layers.

## Color Tokens (Warm Charcoal & Copper Amber)
- `--dash-bg`: `#121110` (primary warm charcoal canvas)
- `--dash-surface`: `#191715` (primary cards, header, sidebar)
- `--dash-surface-elevated`: `#221F1C` (rows, interactive controls, hover state)
- `--dash-surface-subtle`: `#151311` (inset troughs and chart plot backdrop)
- `--dash-border`: `#2E2A26` (1px structural hairline)
- `--dash-border-strong`: `#3F3A34` (active or focused container borders)
- `--dash-text`: `#F4EFEA` (primary bone white, ~15:1 on `#191715`)
- `--dash-text-secondary`: `#B8B0A6` (secondary stone, ~7.8:1 on `#191715`)
- `--dash-text-muted`: `#91887E` (metadata and axis labels, >= 4.7:1 on `#191715`)
- `--dash-accent`: `#D98A2B` (copper amber, reserved for active navigation, primary focus, and key highlights)
- `--dash-accent-hover`: `#E59D42`
- `--dash-accent-tint`: `rgba(217, 138, 43, 0.14)`
- `--dash-success`: `#4A9D6B` (stable service / healthy stock)
- `--dash-warning`: `#D98A2B` (attention needed / low stock)
- `--dash-danger`: `#D9534F` (urgent outage / critical load)
- `--dash-info`: `#5A92B8` (table reservations / informational series)

## Typography
- **Single Workhorse Family:** `Karla` (with `system-ui, sans-serif` fallback) across headings, labels, body copy, and data tables.
- **Numeric Precision:** `font-variant-numeric: tabular-nums` on all prices, counts, percentages, and durations.
- **Casing:** Sentence case for headings and human-readable narrative labels. Avoid uppercase ultra-tracked micro-labels.

## Surface & Interaction Rules
- **No decorative glass, glows, or side stripes:** Solid matte surfaces with `1px` borders (`12px` radius for panels, `8px` for controls).
- **Flattened hierarchy:** Maximum 1 bordered card layer per group; group inner items with whitespace and hairline dividers instead of nested cards.
- **Motion:** `150ms ease` state transitions only; zero infinite pulsing dots; strict `prefers-reduced-motion` support.
- **Accessibility:** Minimum `4.5:1` text contrast, `44px` minimum mobile touch targets, full keyboard `Tab` / `Escape` support, and visible focus outlines.
