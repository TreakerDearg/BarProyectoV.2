import { ChefHat, GlassWater, ArrowRight } from "lucide-react";
import type { DashboardStats } from "../../types/dashboard.types";
import type { DashboardPermissions } from "../../../../utils/permissions";
import { formatCurrency, pluralize } from "../../utils/formatters";
import TrendBadge from "../shared/TrendBadge";
import ZoneOccupancyStrip from "./ZoneOccupancyStrip";

interface ServiceHeroPanelProps {
  data: DashboardStats;
  permissions: DashboardPermissions;
  loading?: boolean;
  onNavigate: (path: string) => void;
}

function getStationColor(load: number) {
  if (load > 75) {
    return {
      label: "Saturada",
      bar: "var(--dash-danger)",
      text: "text-[var(--dash-danger-text)]",
    };
  }
  if (load > 40) {
    return {
      label: "En movimiento",
      bar: "var(--dash-warning)",
      text: "text-[var(--dash-warning-text)]",
    };
  }
  return {
    label: "Despejada",
    bar: "var(--dash-success)",
    text: "text-[var(--dash-success-text)]",
  };
}

export default function ServiceHeroPanel({
  data,
  permissions,
  loading = false,
  onNavigate,
}: ServiceHeroPanelProps) {
  if (loading) {
    return <div className="dash-panel p-5 h-[310px] animate-pulse" />;
  }

  const activeOrders = data.activeOrdersCount ?? 0;
  const todaySales = data.todaySales ?? 0;
  const todayOrders = data.todayOrders ?? 0;
  const avgTime = data.avgOrderTimeMin;
  const occupied = data.tablesSummary?.occupied ?? 0;
  const totalTables = data.tablesSummary?.total ?? 0;
  const barLoad = data.barLoad ?? 0;
  const kitchenLoad = data.kitchenLoad ?? 0;
  const barPending = data.barPendingItems ?? 0;
  const kitchenPending = data.kitchenPendingItems ?? 0;

  const barState = getStationColor(barLoad);
  const kitchenState = getStationColor(kitchenLoad);

  const showSalesAsLead = permissions.canViewSalesData && activeOrders === 0 && todaySales > 0;

  return (
    <section className="dash-panel p-5 flex flex-col gap-5 h-full">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[var(--dash-border)]">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span
              className={`text-4xl font-extrabold tracking-tight dash-tabular leading-none ${
                showSalesAsLead ? "text-[var(--dash-gold-text)]" : "text-[var(--dash-text)]"
              }`}
            >
              {showSalesAsLead ? formatCurrency(todaySales) : activeOrders}
            </span>
            {showSalesAsLead && (
              <TrendBadge value={data.trends?.salesPct} periodLabel="vs período previo" />
            )}
          </div>
          <p className="text-sm font-semibold text-[var(--dash-text-secondary)]">
            {showSalesAsLead
              ? `Caja de hoy · ${pluralize(todayOrders, "cuenta registrada", "cuentas registradas")}`
              : activeOrders === 0
                ? "Comandas activas en barra y cocina"
                : `${pluralize(activeOrders, "comanda en marcha", "comandas en marcha")} (${barPending} barra · ${kitchenPending} cocina)`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 sm:gap-6">
          {permissions.canViewSalesData && !showSalesAsLead && (
            <div>
              <p className="text-xs text-[var(--dash-text-muted)]">Caja de hoy</p>
              <p className="text-lg font-bold text-[var(--dash-gold-text)] dash-tabular">
                {formatCurrency(todaySales)}
              </p>
            </div>
          )}

          <div>
            <p className="text-xs text-[var(--dash-text-muted)]">Mesas ocupadas</p>
            <p className="text-lg font-bold text-[var(--dash-accent-text)] dash-tabular">
              {totalTables > 0 ? `${occupied}/${totalTables}` : "Sin mesas"}
            </p>
          </div>

          <div>
            <p className="text-xs text-[var(--dash-text-muted)]">Ritmo despacho</p>
            <p
              className={`text-lg font-bold dash-tabular ${
                avgTime == null
                  ? "text-[var(--dash-text)]"
                  : avgTime > 20
                    ? "text-[var(--dash-danger-text)]"
                    : avgTime > 12
                      ? "text-[var(--dash-warning-text)]"
                      : "text-[var(--dash-success-text)]"
              }`}
            >
              {avgTime != null ? `${avgTime} min` : "Sin medir"}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[var(--dash-text)]">
            Zonas del establecimiento
          </h3>
          <button
            type="button"
            onClick={() => onNavigate("/tables")}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--dash-accent-text)] hover:text-[var(--dash-accent)] transition-colors"
          >
            <span>Plano de mesas</span>
            <ArrowRight size={13} aria-hidden="true" />
          </button>
        </div>
        <ZoneOccupancyStrip tablesByZone={data.tablesByZone} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 border-t border-[var(--dash-border)] mt-auto">
        {[
          {
            label: "Barra y coctelería",
            icon: <GlassWater size={15} className="text-[var(--dash-gold)]" aria-hidden="true" />,
            pending: barPending,
            load: barLoad,
            state: barState,
          },
          {
            label: "Cocina y despacho",
            icon: <ChefHat size={15} className="text-[var(--dash-accent)]" aria-hidden="true" />,
            pending: kitchenPending,
            load: kitchenLoad,
            state: kitchenState,
          },
        ].map((st) => (
          <div key={st.label} className="pt-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--dash-text)]">
                {st.icon}
                <span>{st.label}</span>
              </span>
              <span className={`text-xs font-semibold ${st.state.text}`}>
                {st.state.label}
              </span>
            </div>

            <div
              className="h-2 rounded-full bg-[var(--dash-surface-subtle)] border border-[var(--dash-border)] overflow-hidden"
              role="progressbar"
              aria-valuenow={st.load}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Carga de ${st.label}`}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${Math.min(st.load, 100)}%`, backgroundColor: st.state.bar }}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-[var(--dash-text-muted)] dash-tabular">
              <span>{pluralize(st.pending, "ítem pendiente", "ítems pendientes")}</span>
              <span>{st.load}% carga</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
