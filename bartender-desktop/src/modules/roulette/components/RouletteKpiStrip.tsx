import { useMemo } from "react";
import { Layers, Receipt, TrendingUp, History } from "lucide-react";
import type { RouletteDrink, RouletteSpinResult } from "../types/roulette";
import {
  RARITY_META,
  computeRouletteEconomics,
  formatCurrencyAR,
} from "../utils/rouletteMath";

interface RouletteKpiStripProps {
  drinks: RouletteDrink[];
  lastResult: RouletteSpinResult | null;
}

export default function RouletteKpiStrip({ drinks, lastResult }: RouletteKpiStripProps) {
  const activeCount = drinks.filter((d) => d && d.active).length;

  const economics = useMemo(() => computeRouletteEconomics(drinks), [drinks]);

  const lastDrink = lastResult?.result ?? null;
  const lastRarityMeta = lastDrink ? RARITY_META[lastDrink.rarity] ?? RARITY_META.COMMON : null;

  return (
    <section
      aria-label="Indicadores de la ruleta"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5"
    >
      <KpiCard
        label="Pool activo"
        value={String(activeCount)}
        detail={`${drinks.length} tragos configurados en total`}
        icon={Layers}
        tone="neutral"
      />
      <KpiCard
        label="Costo promedio"
        value={economics.avgPourCost !== null ? formatCurrencyAR(economics.avgPourCost) : "Sin dato"}
        detail={
          economics.costedCount > 0
            ? `Ponderado sobre ${economics.costedCount} tragos con costo`
            : "Vincula recetas o costos en Productos"
        }
        icon={Receipt}
        tone="gold"
      />
      <KpiCard
        label="Margen esperado"
        value={
          economics.expectedMarginPct !== null
            ? `${Math.round(economics.expectedMarginPct)}%`
            : "Sin dato"
        }
        detail={
          economics.avgPrice !== null
            ? `Precio medio ponderado ${formatCurrencyAR(economics.avgPrice)}`
            : "Requiere precio y costo cargados"
        }
        icon={TrendingUp}
        tone="success"
      />
      <KpiCard
        label="Último giro"
        value={lastDrink ? lastDrink.name : "Sin giros"}
        detail={
          lastRarityMeta
            ? `Rareza ${lastRarityMeta.label}${lastResult?.meta.pityTriggered ? " (Pity)" : ""}`
            : "Aún no se registran giros en esta sesión"
        }
        icon={History}
        tone="accent"
        capitalize
      />
    </section>
  );
}

function KpiCard({
  label,
  value,
  detail,
  icon: Icon,
  tone,
  capitalize = false,
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof Layers;
  tone: "neutral" | "gold" | "success" | "accent";
  capitalize?: boolean;
}) {
  const toneStyles: Record<typeof tone, { iconWrap: string; valueClass: string }> = {
    neutral: {
      iconWrap: "bg-[var(--dash-surface-elevated)] border-[var(--dash-border)] text-[var(--dash-text-secondary)]",
      valueClass: "text-[var(--dash-text)]",
    },
    gold: {
      iconWrap: "bg-[var(--dash-gold-tint)] border-[var(--dash-gold-border)] text-[var(--dash-gold-text)]",
      valueClass: "text-[var(--dash-gold-text)]",
    },
    success: {
      iconWrap: "bg-[var(--dash-success-tint)] border-[var(--dash-success-border)] text-[var(--dash-success-text)]",
      valueClass: "text-[var(--dash-success-text)]",
    },
    accent: {
      iconWrap: "bg-[var(--dash-accent-tint)] border-[var(--dash-accent-border)] text-[var(--dash-accent-text)]",
      valueClass: "text-[var(--dash-text)]",
    },
  };

  const styles = toneStyles[tone];

  return (
    <div className="rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] px-4 py-3.5 flex items-center justify-between gap-3 shadow-[var(--dash-shadow-card)]">
      <div className="min-w-0">
        <p className="text-xs font-medium text-[var(--dash-text-muted)]">{label}</p>
        <p
          className={`text-xl font-bold tracking-tight tabular-nums truncate mt-1 ${styles.valueClass} ${
            capitalize ? "capitalize" : ""
          }`}
          title={value}
        >
          {value}
        </p>
        <p className="text-[11px] text-[var(--dash-text-muted)] mt-0.5 truncate">{detail}</p>
      </div>
      <div
        className={`w-10 h-10 rounded-full border flex items-center justify-center shrink-0 ${styles.iconWrap}`}
        aria-hidden="true"
      >
        <Icon size={17} />
      </div>
    </div>
  );
}
