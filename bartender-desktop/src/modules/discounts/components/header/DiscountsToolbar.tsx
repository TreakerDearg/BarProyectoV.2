import { Activity, Percent, RefreshCw, ShieldAlert, Tag, TrendingUp } from "lucide-react";
import type { SalonMode } from "../../../../store/salonUiStore";

export type DiscountView = "manual" | "dynamic-pricing" | "promotions" | "events";

interface DiscountsToolbarProps {
  currentView: DiscountView;
  onViewChange: (view: DiscountView) => void;
  salonMode: SalonMode;
  onModeChange: (mode: SalonMode) => void;
  pendingCount: number;
  onOpenApprovals?: () => void;
  onRefresh?: () => void;
  refreshing?: boolean;
  summaryText: string;
}

const TABS: Array<{ id: DiscountView; label: string; icon: typeof Percent }> = [
  { id: "manual", label: "Manual", icon: Percent },
  { id: "dynamic-pricing", label: "Precios dinámicos", icon: TrendingUp },
  { id: "promotions", label: "Promociones", icon: Tag },
  { id: "events", label: "Eventos", icon: Activity },
];

export default function DiscountsToolbar({
  currentView,
  onViewChange,
  salonMode,
  onModeChange,
  pendingCount,
  onOpenApprovals,
  onRefresh,
  refreshing = false,
  summaryText,
}: DiscountsToolbarProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--dash-text)]">
            Descuentos y precios
          </h1>
          <p className="mt-1 text-sm text-[var(--dash-text-muted)] dash-tabular">
            {summaryText}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {pendingCount > 0 && onOpenApprovals && (
            <button
              type="button"
              onClick={onOpenApprovals}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)] hover:opacity-90 transition-opacity dash-tabular"
            >
              <ShieldAlert size={14} />
              {pendingCount} pendiente{pendingCount === 1 ? "" : "s"}
            </button>
          )}

          <div
            role="group"
            aria-label="Nivel de detalle"
            className="inline-flex rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface)] p-1"
          >
            {(
              [
                { id: "esencial", label: "Esencial" },
                { id: "metricas", label: "Métricas" },
              ] as const
            ).map((opt) => {
              const active = salonMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onModeChange(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    active
                      ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                      : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              aria-label="Actualizar datos"
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] hover:border-[var(--dash-border-strong)] transition-colors"
            >
              <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
            </button>
          )}
        </div>
      </div>

      {/* Navegación principal del módulo */}
      <nav
        aria-label="Vistas de descuentos y precios"
        className="flex flex-wrap items-center gap-1.5 border-b border-[var(--dash-border)] pb-3"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = currentView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onViewChange(tab.id)}
              aria-current={active ? "page" : undefined}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                active
                  ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                  : "border-transparent text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-surface)]"
              }`}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
