import { ChefHat, Plus, RefreshCw, SlidersHorizontal, Wine } from "lucide-react";
import type { SalonMode } from "../../../../store/salonUiStore";
import type { StationFilter } from "../../hooks/useOrders";

interface OrdersToolbarProps {
  totalActive: number;
  barItemsCount: number;
  kitchenItemsCount: number;
  stationFilter: StationFilter;
  onStationChange: (station: StationFilter) => void;
  salonMode: SalonMode;
  onModeChange: (mode: SalonMode) => void;
  onRefresh: () => void;
  loading: boolean;
  onNewOrder: () => void;
}

const STATION_OPTIONS: { id: StationFilter; label: string; icon: typeof Wine | null }[] = [
  { id: "all", label: "Todas", icon: null },
  { id: "drink", label: "Barra", icon: Wine },
  { id: "food", label: "Cocina", icon: ChefHat },
];

export default function OrdersToolbar({
  totalActive,
  barItemsCount,
  kitchenItemsCount,
  stationFilter,
  onStationChange,
  salonMode,
  onModeChange,
  onRefresh,
  loading,
  onNewOrder,
}: OrdersToolbarProps) {
  const summaryText =
    totalActive > 0
      ? `${totalActive} ${totalActive === 1 ? "comanda activa" : "comandas activas"} · ${barItemsCount} en barra, ${kitchenItemsCount} en cocina`
      : "Sin comandas activas en cola en este momento";

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--dash-text)]">
          Pedidos
        </h1>
        <p className="mt-1 text-sm text-[var(--dash-text-muted)] dash-tabular">
          {summaryText}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {/* Filtro de estación */}
        <div
          className="inline-flex items-center rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface)] p-1"
          role="group"
          aria-label="Filtrar por estación"
        >
          {STATION_OPTIONS.map(({ id, label, icon: Icon }) => {
            const active = stationFilter === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onStationChange(id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors min-h-[34px] ${
                  active
                    ? "bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)] border border-[var(--dash-accent-border)]"
                    : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
                }`}
              >
                {Icon && <Icon className="h-3.5 w-3.5" />}
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Densidad de vista */}
        <div
          className="inline-flex items-center rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface)] p-1"
          role="group"
          aria-label="Nivel de detalle"
        >
          <button
            type="button"
            onClick={() => onModeChange("simple")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors min-h-[34px] ${
              salonMode === "simple"
                ? "bg-[var(--dash-surface-elevated)] text-[var(--dash-text)] border border-[var(--dash-border-strong)]"
                : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
            }`}
          >
            Esencial
          </button>
          <button
            type="button"
            onClick={() => onModeChange("advanced")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors min-h-[34px] ${
              salonMode === "advanced"
                ? "bg-[var(--dash-surface-elevated)] text-[var(--dash-text)] border border-[var(--dash-border-strong)]"
                : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Métricas</span>
          </button>
        </div>

        {/* Actualizar */}
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          aria-label="Actualizar pedidos"
          title="Actualizar cola de pedidos"
          className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] hover:border-[var(--dash-border-strong)] hover:text-[var(--dash-text)] transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </button>

        {/* Nueva comanda */}
        <button
          type="button"
          onClick={onNewOrder}
          className="inline-flex items-center gap-2 rounded-[var(--dash-radius-control)] bg-[var(--dash-accent)] hover:bg-[var(--dash-accent-hover)] text-[var(--dash-on-accent)] px-4 h-10 text-sm font-semibold transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Nueva comanda</span>
        </button>
      </div>
    </div>
  );
}
