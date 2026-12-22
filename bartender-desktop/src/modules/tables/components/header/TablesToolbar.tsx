import { HelpCircle, LayoutGrid, Map as MapIcon, Plus, RefreshCw, SlidersHorizontal } from "lucide-react";
import type { TablesView } from "../../../../store/tablesUiStore";
import type { TablesDensity } from "../../hooks/useTablesWorkspace";

interface TablesToolbarProps {
  stats: {
    total: number;
    occupied: number;
    available: number;
    reserved: number;
    totalCapacity: number;
  };
  view: TablesView;
  onViewChange: (view: TablesView) => void;
  density: TablesDensity;
  onDensityChange: (density: TablesDensity) => void;
  loading: boolean;
  onRefresh: () => void;
  onNewTable: () => void;
  onOpenTutorial: () => void;
}

export default function TablesToolbar({
  stats,
  view,
  onViewChange,
  density,
  onDensityChange,
  loading,
  onRefresh,
  onNewTable,
  onOpenTutorial,
}: TablesToolbarProps) {
  const summaryText =
    stats.total > 0
      ? `${stats.total} mesas · ${stats.occupied} ocupadas, ${stats.available} libres, ${stats.reserved} reservadas · ${stats.totalCapacity} plazas`
      : "Sin mesas configuradas en el salón";

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--dash-text)]">
          Mesas
        </h1>
        <p className="mt-1 text-sm text-[var(--dash-text-muted)] dash-tabular">
          {summaryText}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {/* Vista: Cuadrícula vs Plano */}
        <div
          className="inline-flex items-center rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface)] p-1"
          role="group"
          aria-label="Modo de visualización del salón"
        >
          <button
            type="button"
            onClick={() => onViewChange("grid")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors min-h-[34px] ${
              view === "grid"
                ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Cuadrícula</span>
          </button>
          <button
            type="button"
            onClick={() => onViewChange("spatial")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors min-h-[34px] ${
              view === "spatial"
                ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            <span>Plano</span>
          </button>
        </div>

        {/* Densidad: Esencial vs Métricas */}
        <div
          className="inline-flex items-center rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface)] p-1"
          role="group"
          aria-label="Nivel de métricas"
        >
          <button
            type="button"
            onClick={() => onDensityChange("essential")}
            className={`inline-flex items-center rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors min-h-[34px] ${
              density === "essential"
                ? "bg-[var(--dash-surface-elevated)] text-[var(--dash-text)] border border-[var(--dash-border-strong)]"
                : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
            }`}
          >
            Esencial
          </button>
          <button
            type="button"
            onClick={() => onDensityChange("metrics")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors min-h-[34px] ${
              density === "metrics"
                ? "bg-[var(--dash-surface-elevated)] text-[var(--dash-text)] border border-[var(--dash-border-strong)]"
                : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Métricas</span>
          </button>
        </div>

        {/* Guía rápida */}
        <button
          type="button"
          onClick={onOpenTutorial}
          aria-label="Ver guía rápida del salón"
          title="Guía de flujo de mesas"
          className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] hover:border-[var(--dash-border-strong)] hover:text-[var(--dash-text)] transition-colors"
        >
          <HelpCircle className="h-4 w-4" />
        </button>

        {/* Sincronizar */}
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          aria-label="Actualizar estado de mesas"
          title="Actualizar mesas"
          className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] hover:border-[var(--dash-border-strong)] hover:text-[var(--dash-text)] transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </button>

        {/* Nueva mesa */}
        <button
          type="button"
          onClick={onNewTable}
          className="inline-flex items-center gap-2 rounded-[var(--dash-radius-control)] bg-[var(--dash-accent)] hover:bg-[var(--dash-accent-hover)] text-[var(--dash-on-accent)] px-4 h-10 text-sm font-semibold transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Nueva mesa</span>
        </button>
      </div>
    </div>
  );
}
