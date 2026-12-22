import { PackageX, AlertTriangle, CheckCircle2, ArrowRight } from "lucide-react";
import type { InventorySummary } from "../../types/dashboard.types";

interface StockWatchMiniCardProps {
  inventory: InventorySummary;
  onOpenInventory: () => void;
}

export default function StockWatchMiniCard({
  inventory,
  onOpenInventory,
}: StockWatchMiniCardProps) {
  const out = inventory?.outOfStock ?? 0;
  const low = inventory?.lowStock ?? 0;
  const optimal = inventory?.optimalItems ?? 0;

  return (
    <section className="dash-panel p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-bold text-[var(--dash-text)]">Vigía de inventario</h3>
        <button
          type="button"
          onClick={onOpenInventory}
          className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-md text-xs font-semibold text-[var(--dash-accent-text)] hover:bg-[var(--dash-surface-hover)] transition-colors"
        >
          <span>Ver stock</span>
          <ArrowRight size={13} aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-lg border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-[var(--dash-danger-text)]">
            <PackageX size={13} aria-hidden="true" />
            <span className="text-[11px] font-semibold">Agotados</span>
          </div>
          <p className="text-xl font-bold text-[var(--dash-danger-text)] mt-1 dash-tabular">
            {out}
          </p>
        </div>

        <div className="rounded-lg border border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-[var(--dash-warning-text)]">
            <AlertTriangle size={13} aria-hidden="true" />
            <span className="text-[11px] font-semibold">Bajos</span>
          </div>
          <p className="text-xl font-bold text-[var(--dash-warning-text)] mt-1 dash-tabular">
            {low}
          </p>
        </div>

        <div className="rounded-lg border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-[var(--dash-success-text)]">
            <CheckCircle2 size={13} aria-hidden="true" />
            <span className="text-[11px] font-semibold">OK</span>
          </div>
          <p className="text-xl font-bold text-[var(--dash-success-text)] mt-1 dash-tabular">
            {optimal}
          </p>
        </div>
      </div>
    </section>
  );
}
