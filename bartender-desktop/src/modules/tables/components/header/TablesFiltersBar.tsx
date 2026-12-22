import { CalendarClock, DollarSign, LayoutGrid, Search, Users, X } from "lucide-react";
import type { LocationFilter, StatusFilter, TablesDensity } from "../../hooks/useTablesWorkspace";
import type { Table } from "../../types/table";
import { formatCurrency } from "../../utils/tableFormatters";

interface TablesFiltersBarProps {
  tables: Table[];
  locationFilter: LocationFilter;
  onLocationChange: (loc: LocationFilter) => void;
  statusFilter: StatusFilter;
  onStatusChange: (status: StatusFilter) => void;
  search: string;
  onSearchChange: (val: string) => void;
  density: TablesDensity;
  stats: {
    total: number;
    available: number;
    occupied: number;
    reserved: number;
    maintenance: number;
    totalCapacity: number;
    occupiedCapacity: number;
    totalRevenue: number;
  };
}

const LOCATION_OPTIONS: { value: LocationFilter; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "indoor", label: "Salón" },
  { value: "outdoor", label: "Terraza" },
  { value: "bar", label: "Barra" },
];

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "available", label: "Libres" },
  { value: "occupied", label: "Ocupadas" },
  { value: "reserved", label: "Reservadas" },
  { value: "maintenance", label: "Limpieza" },
];

export default function TablesFiltersBar({
  tables,
  locationFilter,
  onLocationChange,
  statusFilter,
  onStatusChange,
  search,
  onSearchChange,
  density,
  stats,
}: TablesFiltersBarProps) {
  const occPct =
    stats.total > 0 ? Math.round((stats.occupied / stats.total) * 100) : 0;

  return (
    <div className="space-y-3">
      {/* Tira única de KPIs en modo Métricas */}
      {density === "metrics" && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <KpiTile
            label="Ocupación actual"
            value={`${stats.occupied}/${stats.total}`}
            helper={`${occPct}% de mesas activas`}
            tone="warning"
            icon={LayoutGrid}
          />
          <KpiTile
            label="Plazas en uso"
            value={`${stats.occupiedCapacity}/${stats.totalCapacity}`}
            helper={`${stats.available} mesas libres`}
            tone="success"
            icon={Users}
          />
          <KpiTile
            label="Consumo en curso"
            value={formatCurrency(stats.totalRevenue)}
            helper="Cuentas abiertas ahora"
            tone="gold"
            icon={DollarSign}
          />
          <KpiTile
            label="Reservas y limpieza"
            value={`${stats.reserved} / ${stats.maintenance}`}
            helper="Reservadas / En limpieza"
            tone="accent"
            icon={CalendarClock}
          />
        </div>
      )}

      {/* Filtros por zona, estado y buscador */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between border-b border-[var(--dash-border)] pb-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* Zonas */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar por zona">
            {LOCATION_OPTIONS.map((loc) => {
              const active = locationFilter === loc.value;
              const count =
                loc.value === "all"
                  ? tables.length
                  : tables.filter((t) => t.location === loc.value).length;

              return (
                <button
                  key={loc.value}
                  type="button"
                  onClick={() => onLocationChange(loc.value)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors min-h-[34px] ${
                    active
                      ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                      : "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] hover:border-[var(--dash-border-strong)]"
                  }`}
                >
                  <span>{loc.label}</span>
                  <span className="text-[11px] opacity-80 dash-tabular">{count}</span>
                </button>
              );
            })}
          </div>

          <span className="hidden sm:inline-block h-4 w-px bg-[var(--dash-border)]" />

          {/* Estados */}
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filtrar por estado">
            {STATUS_OPTIONS.map((st) => {
              const active = statusFilter === st.value;
              return (
                <button
                  key={st.value}
                  type="button"
                  onClick={() => onStatusChange(st.value)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors min-h-[32px] ${
                    active
                      ? "bg-[var(--dash-surface-elevated)] text-[var(--dash-text)] border border-[var(--dash-border-strong)]"
                      : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
                  }`}
                >
                  {st.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Buscador */}
        <div className="relative w-full xl:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--dash-text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Mesa, PIN o cliente..."
            aria-label="Buscar mesa por número, código o cliente"
            className="h-9 w-full rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface)] pl-8 pr-8 text-xs sm:text-sm text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:border-[var(--dash-accent)] focus:outline-none"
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
    </div>
  );
}

function KpiTile({
  label,
  value,
  helper,
  tone,
  icon: Icon,
}: {
  label: string;
  value: string;
  helper: string;
  tone: "warning" | "success" | "gold" | "accent";
  icon: typeof LayoutGrid;
}) {
  const toneClasses: Record<typeof tone, string> = {
    warning: "text-[var(--dash-warning-text)] bg-[var(--dash-warning-tint)]",
    success: "text-[var(--dash-success-text)] bg-[var(--dash-success-tint)]",
    gold: "text-[var(--dash-gold-text)] bg-[var(--dash-gold-tint)]",
    accent: "text-[var(--dash-accent-text)] bg-[var(--dash-accent-tint)]",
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
