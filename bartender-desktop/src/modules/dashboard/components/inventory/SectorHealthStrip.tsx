import { Wine, ChefHat, Package } from "lucide-react";
import type { InventorySummary } from "../../types/dashboard.types";

interface SectorHealthStripProps {
  bySector: InventorySummary["bySector"];
}

const SECTORS = [
  { key: "bar" as const, label: "Barra y bebidas", icon: Wine },
  { key: "kitchen" as const, label: "Cocina y cocina fría", icon: ChefHat },
  { key: "general" as const, label: "Depósito general", icon: Package },
];

export default function SectorHealthStrip({ bySector }: SectorHealthStripProps) {
  return (
    <section className="dash-panel p-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 divide-y md:divide-y-0 md:divide-x divide-[var(--dash-border)]">
        {SECTORS.map(({ key, label, icon: Icon }, idx) => {
          const info = bySector?.[key] ?? { outOfStock: 0, lowStock: 0 };
          const totalIssues = info.outOfStock + info.lowStock;
          const badge =
            info.outOfStock > 0
              ? {
                  label: "Urgente",
                  cls: "bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)] border-[var(--dash-danger-border)]",
                }
              : info.lowStock > 0
                ? {
                    label: "Revisar",
                    cls: "bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)] border-[var(--dash-warning-border)]",
                  }
                : {
                    label: "Estable",
                    cls: "bg-[var(--dash-success-tint)] text-[var(--dash-success-text)] border-[var(--dash-success-border)]",
                  };

          return (
            <div
              key={key}
              className={`space-y-2 ${idx > 0 ? "pt-4 md:pt-0 md:pl-4" : ""}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--dash-text)]">
                  <Icon size={15} className="text-[var(--dash-accent)]" aria-hidden="true" />
                  <span>{label}</span>
                </span>
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${badge.cls}`}>
                  {badge.label}
                </span>
              </div>

              <div className="flex items-center gap-3 text-xs dash-tabular">
                <span className={info.outOfStock > 0 ? "text-[var(--dash-danger-text)] font-semibold" : "text-[var(--dash-text-muted)]"}>
                  {info.outOfStock} agotados
                </span>
                <span className="text-[var(--dash-border-strong)]">·</span>
                <span className={info.lowStock > 0 ? "text-[var(--dash-warning-text)] font-semibold" : "text-[var(--dash-text-muted)]"}>
                  {info.lowStock} bajo mínimo
                </span>
                {totalIssues === 0 && (
                  <>
                    <span className="text-[var(--dash-border-strong)]">·</span>
                    <span className="text-[var(--dash-success-text)]">Sin alertas</span>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
