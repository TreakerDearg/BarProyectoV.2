import type { RouletteRarity } from "../types/roulette";
import { RARITY_META } from "../utils/rouletteMath";

interface Props {
  rarity: RouletteRarity | string;
  size?: "sm" | "md";
}

export default function RarityBadge({ rarity = "COMMON", size = "md" }: Props) {
  const meta =
    RARITY_META[rarity as RouletteRarity] ?? RARITY_META.COMMON;
  const sizeClass =
    size === "sm"
      ? "px-2 py-0.5 text-[11px]"
      : "px-2.5 py-0.5 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold rounded-[var(--dash-radius-control)] border whitespace-nowrap ${meta.bgClass} ${meta.textClass} ${meta.borderClass} ${sizeClass}`}
    >
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: meta.hex }}
        aria-hidden="true"
      />
      <span>{meta.label}</span>
    </span>
  );
}
