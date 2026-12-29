import { useMemo } from "react";
import type { RouletteDrink } from "../../types/roulette";
import { RARITY_META, RARITY_ORDER } from "../../utils/rouletteMath";

interface DistributionDonutProps {
  drinks: RouletteDrink[];
}

export default function DistributionDonut({ drinks }: DistributionDonutProps) {
  const active = useMemo(() => drinks.filter((d) => d && d.active), [drinks]);

  const segments = useMemo(() => {
    const grouped = RARITY_ORDER.map((rarity) => {
      const group = active.filter((d) => d.rarity === rarity);
      const pct = group.reduce((sum, d) => sum + (d.probability ?? 0), 0);
      return {
        rarity,
        meta: RARITY_META[rarity],
        count: group.length,
        pct,
      };
    }).filter((s) => s.pct > 0);

    const total = grouped.reduce((sum, s) => sum + s.pct, 0) || 100;
    const radius = 58;
    const circumference = 2 * Math.PI * radius;

    return grouped.reduce<
      Array<{
        rarity: (typeof grouped)[number]["rarity"];
        meta: (typeof grouped)[number]["meta"];
        count: number;
        pct: number;
        radius: number;
        circumference: number;
        dash: number;
        offset: number;
      }>
    >((acc, s) => {
      const frac = s.pct / total;
      const dash = frac * circumference;
      const prev = acc[acc.length - 1];
      const currentOffset = prev ? prev.offset + prev.dash : 0;
      acc.push({
        ...s,
        radius,
        circumference,
        dash,
        offset: currentOffset,
      });
      return acc;
    }, []);
  }, [active]);

  const totalPct = active.reduce((sum, d) => sum + (d.probability ?? 0), 0);

  return (
    <section className="rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] p-4 shadow-[var(--dash-shadow-card)]">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-[var(--dash-text)]">
          Distribución en vivo
        </h3>
        <span className="text-xs font-semibold tabular-nums text-[var(--dash-success-text)]">
          {active.length > 0 ? `${Math.min(100, totalPct).toFixed(1)}%` : "0.0%"}
        </span>
      </div>

      <div className="flex items-center justify-center py-2">
        <div className="relative w-40 h-40">
          <svg
            viewBox="0 0 150 150"
            role="img"
            aria-label="Distribución porcentual por rareza"
            className="w-full h-full -rotate-90"
          >
            <circle
              cx="75"
              cy="75"
              r="58"
              fill="none"
              stroke="var(--dash-border)"
              strokeWidth="16"
            />
            {segments.map((seg) => (
              <circle
                key={seg.rarity}
                cx="75"
                cy="75"
                r={seg.radius}
                fill="none"
                stroke={seg.meta.hex}
                strokeWidth="16"
                strokeDasharray={`${seg.dash} ${seg.circumference - seg.dash}`}
                strokeDashoffset={-seg.offset}
                className="transition-all duration-300"
              />
            ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] uppercase tracking-wider text-[var(--dash-text-muted)]">
              Estado
            </span>
            <span className="text-sm font-bold text-[var(--dash-text)]">
              {active.length > 0 ? "Listo" : "Vacío"}
            </span>
          </div>
        </div>
      </div>

      <ul className="mt-3 space-y-2 border-t border-[var(--dash-border)] pt-3">
        {RARITY_ORDER.map((rarity) => {
          const meta = RARITY_META[rarity];
          const group = active.filter((d) => d.rarity === rarity);
          const pct = group.reduce((sum, d) => sum + (d.probability ?? 0), 0);
          return (
            <li key={rarity} className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-2 text-[var(--dash-text-secondary)]">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: meta.hex }}
                  aria-hidden="true"
                />
                <span>{meta.label}</span>
                <span className="text-[var(--dash-text-muted)] tabular-nums">({group.length})</span>
              </span>
              <span className="font-semibold tabular-nums text-[var(--dash-text)]">
                {pct.toFixed(1)}%
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
