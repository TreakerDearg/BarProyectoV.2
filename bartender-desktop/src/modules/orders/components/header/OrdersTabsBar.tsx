import { CheckCircle2, Clock, Flame, History, ListFilter, Search, Timer, X } from "lucide-react";
import type { SalonMode } from "../../../../store/salonUiStore";
import type { OrderTab, TableChipOption } from "../../hooks/useOrders";

interface OrdersTabsBarProps {
  activeTab: OrderTab;
  onTabChange: (tab: OrderTab) => void;
  counts: {
    pending: number;
    inProgress: number;
    history: number;
    all: number;
  };
  search: string;
  onSearchChange: (val: string) => void;
  tableFilter: string | null;
  onTableFilterChange: (key: string | null) => void;
  availableTables: TableChipOption[];
  salonMode: SalonMode;
  stats: {
    pendingCount: number;
    inProgressCount: number;
    avgWaitMinutes: number;
    hasLiveWaitSample: boolean;
    readyItemsCount: number;
  };
}

export default function OrdersTabsBar({
  activeTab,
  onTabChange,
  counts,
  search,
  onSearchChange,
  tableFilter,
  onTableFilterChange,
  availableTables,
  salonMode,
  stats,
}: OrdersTabsBarProps) {
  const tabs: { id: OrderTab; label: string; count: number; icon: typeof Clock }[] = [
    { id: "pending", label: "Pendientes", count: counts.pending, icon: Clock },
    { id: "in-progress", label: "En preparación", count: counts.inProgress, icon: Flame },
    { id: "history", label: "Historial", count: counts.history, icon: History },
    { id: "all", label: "Todas", count: counts.all, icon: ListFilter },
  ];

  return (
    <div className="space-y-3">
      {/* Pestañas de estado + buscador */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b border-[var(--dash-border)] pb-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Estados de comandas">
          {tabs.map(({ id, label, count, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange(id)}
                className={`inline-flex items-center gap-2 rounded-[var(--dash-radius-control)] px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors min-h-[38px] ${
                  active
                    ? "bg-[var(--dash-surface-elevated)] text-[var(--dash-text)] border border-[var(--dash-border-strong)]"
                    : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-surface)] border border-transparent"
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 ${
                    active ? "text-[var(--dash-gold)]" : "text-[var(--dash-text-muted)]"
                  }`}
                />
                <span>{label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold dash-tabular ${
                    active
                      ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                      : "bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Buscador */}
        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--dash-text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar mesa, producto o nota..."
            aria-label="Buscar pedidos por mesa, producto o nota"
            className="h-10 w-full rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface)] pl-9 pr-8 text-sm text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:border-[var(--dash-accent)] focus:outline-none transition-colors"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Limpiar búsqueda"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Filtro rápido por mesa activa */}
      {availableTables.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-medium text-[var(--dash-text-muted)]">
            Mesas en curso:
          </span>
          <button
            type="button"
            onClick={() => onTableFilterChange(null)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors min-h-[30px] ${
              tableFilter === null
                ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                : "bg-[var(--dash-surface)] text-[var(--dash-text-muted)] border border-[var(--dash-border)] hover:text-[var(--dash-text)]"
            }`}
          >
            Todas
          </button>
          {availableTables.map((table) => {
            const active = tableFilter === table.key;
            return (
              <button
                key={table.key}
                type="button"
                onClick={() => onTableFilterChange(active ? null : table.key)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors dash-tabular min-h-[30px] ${
                  active
                    ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                    : "bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] border border-[var(--dash-border)] hover:border-[var(--dash-border-strong)]"
                }`}
              >
                {table.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Tira opcional de métricas operativas */}
      {salonMode === "advanced" && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <MetricTile
            label="Pendientes"
            value={String(stats.pendingCount)}
            helper="Esperando inicio"
            tone="warning"
            icon={Clock}
          />
          <MetricTile
            label="En preparación"
            value={String(stats.inProgressCount)}
            helper="Barra o cocina activas"
            tone="gold"
            icon={Flame}
          />
          <MetricTile
            label="Espera promedio"
            value={stats.hasLiveWaitSample ? `${stats.avgWaitMinutes} min` : "Sin muestra"}
            helper="Comandas recientes (< 24h)"
            tone={stats.avgWaitMinutes >= 15 ? "danger" : "accent"}
            icon={Timer}
          />
          <MetricTile
            label="Ítems listos"
            value={String(stats.readyItemsCount)}
            helper="Para retirar y servir"
            tone="success"
            icon={CheckCircle2}
          />
        </div>
      )}
    </div>
  );
}

function MetricTile({
  label,
  value,
  helper,
  tone,
  icon: Icon,
}: {
  label: string;
  value: string;
  helper: string;
  tone: "warning" | "gold" | "accent" | "success" | "danger";
  icon: typeof Clock;
}) {
  const toneClasses: Record<typeof tone, string> = {
    warning: "text-[var(--dash-warning-text)] bg-[var(--dash-warning-tint)]",
    gold: "text-[var(--dash-gold-text)] bg-[var(--dash-gold-tint)]",
    accent: "text-[var(--dash-accent-text)] bg-[var(--dash-accent-tint)]",
    success: "text-[var(--dash-success-text)] bg-[var(--dash-success-tint)]",
    danger: "text-[var(--dash-danger-text)] bg-[var(--dash-danger-tint)]",
  };

  return (
    <div className="dash-panel flex items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-[var(--dash-text-muted)]">{label}</p>
        <p className="mt-0.5 text-lg font-bold text-[var(--dash-text)] dash-tabular truncate">
          {value}
        </p>
        <p className="text-[11px] text-[var(--dash-text-muted)] truncate">{helper}</p>
      </div>
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${toneClasses[tone]}`}>
        <Icon className="h-4 w-4" />
      </div>
    </div>
  );
}
