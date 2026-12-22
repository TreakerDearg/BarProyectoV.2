import { RefreshCcw, Plus, CalendarPlus, GlassWater, Armchair } from "lucide-react";
import type { DashboardMode, DashboardView } from "../../types/dashboard.types";
import { hasAnyPermission, hasPermission } from "../../../../utils/permissions";
import { formatTime } from "../../utils/formatters";

interface DashboardToolbarProps {
  view: DashboardView;
  mode: DashboardMode;
  range: string;
  allowedTabs: DashboardView[];
  allowedModes: DashboardMode[];
  lastSync: string | null;
  loading: boolean;
  onViewChange: (view: DashboardView) => void;
  onModeChange: (mode: DashboardMode) => void;
  onRangeChange: (range: string) => void;
  onRefresh: () => void;
  onNavigate: (path: string) => void;
}

const TAB_LABELS: Record<DashboardView, string> = {
  operation: "En vivo",
  analytics: "Negocio y ventas",
  inventory: "Stock y reposición",
};

const MODE_LABELS: Record<DashboardMode, string> = {
  simple: "Esencial",
  medium: "Turno",
  advanced: "Completo",
};

export default function DashboardToolbar({
  view,
  mode,
  range,
  allowedTabs,
  allowedModes,
  lastSync,
  loading,
  onViewChange,
  onModeChange,
  onRangeChange,
  onRefresh,
  onNavigate,
}: DashboardToolbarProps) {
  const canCreateOrder = hasPermission("canCreateOrders");
  const canManageReservations = hasPermission("canManageReservations");
  const canViewMenu = hasAnyPermission("canCreateOrders", "canEditOrders", "canViewInventory");

  const showRange = view === "analytics" || (view === "operation" && mode !== "simple");

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Vistas del dashboard"
          className="flex flex-wrap items-center gap-1 p-1 rounded-[10px] bg-[var(--dash-surface)] border border-[var(--dash-border)]"
          style={{ boxShadow: "var(--dash-shadow-card)" }}
        >
          {allowedTabs.map((tab) => {
            const active = view === tab;
            return (
              <button
                key={tab}
                type="button"
                aria-pressed={active}
                onClick={() => onViewChange(tab)}
                className={`min-h-[40px] px-3.5 py-2 rounded-[7px] text-sm font-semibold transition-colors ${
                  active
                    ? "bg-[var(--dash-accent)] text-[var(--dash-on-accent)]"
                    : "text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-surface-hover)]"
                }`}
              >
                {TAB_LABELS[tab]}
              </button>
            );
          })}
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          {canCreateOrder && (
            <button
              type="button"
              onClick={() => onNavigate("/orders")}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-[8px] bg-[var(--dash-accent)] text-[var(--dash-on-accent)] text-sm font-semibold hover:bg-[var(--dash-accent-hover)] transition-colors"
            >
              <Plus size={15} aria-hidden="true" />
              <span>Nueva comanda</span>
            </button>
          )}
          {canManageReservations && (
            <button
              type="button"
              onClick={() => onNavigate("/reservations")}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-[8px] bg-[var(--dash-surface)] border border-[var(--dash-border-strong)] text-sm font-semibold text-[var(--dash-text)] hover:border-[var(--dash-accent)] transition-colors"
            >
              <CalendarPlus size={15} className="text-[var(--dash-accent)]" aria-hidden="true" />
              <span>Nueva reserva</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate("/tables")}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-[8px] bg-[var(--dash-surface)] border border-[var(--dash-border)] text-sm font-medium text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] hover:border-[var(--dash-border-strong)] transition-colors"
          >
            <Armchair size={15} aria-hidden="true" />
            <span>Mesas</span>
          </button>
          {canViewMenu && (
            <button
              type="button"
              onClick={() => onNavigate("/products")}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-[8px] bg-[var(--dash-surface)] border border-[var(--dash-border)] text-sm font-medium text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] hover:border-[var(--dash-border-strong)] transition-colors"
            >
              <GlassWater size={15} aria-hidden="true" />
              <span>Carta</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {allowedModes.length > 1 && (
            <div
              className="flex items-center gap-1 p-1 rounded-[9px] bg-[var(--dash-surface)] border border-[var(--dash-border)]"
              role="group"
              aria-label="Nivel de detalle"
            >
              {allowedModes.map((m) => {
                const active = mode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onModeChange(m)}
                    className={`min-h-[34px] px-3 py-1 rounded-[6px] text-xs font-semibold transition-colors ${
                      active
                        ? "bg-[var(--dash-surface-elevated)] text-[var(--dash-text)] border border-[var(--dash-border-strong)]"
                        : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
                    }`}
                  >
                    {MODE_LABELS[m]}
                  </button>
                );
              })}
            </div>
          )}

          {showRange && (
            <label className="inline-flex items-center gap-2">
              <span className="sr-only">Período de análisis</span>
              <select
                value={range}
                onChange={(e) => onRangeChange(e.target.value)}
                aria-label="Período de análisis"
                className="dash-select"
              >
                <option value="1">Hoy</option>
                <option value="7">Últimos 7 días</option>
                <option value="30">Últimos 30 días</option>
                <option value="90">Últimos 90 días</option>
              </select>
            </label>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-[var(--dash-text-muted)] dash-tabular">
            {lastSync ? `Actualizado ${formatTime(lastSync)}` : "Sincronizando datos"}
          </span>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-[8px] border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs font-semibold text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] hover:border-[var(--dash-border-strong)] disabled:opacity-50 transition-colors"
          >
            <RefreshCcw size={13} className={loading ? "animate-spin" : ""} aria-hidden="true" />
            <span>{loading ? "Actualizando" : "Actualizar"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
