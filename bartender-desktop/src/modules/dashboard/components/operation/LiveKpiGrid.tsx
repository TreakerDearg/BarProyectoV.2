import { ShoppingBag, Armchair, DollarSign, Clock } from "lucide-react";
import type { DashboardMode, DashboardStats } from "../../types/dashboard.types";
import type { DashboardPermissions } from "../../../../utils/permissions";
import { MetricTile, type MetricTileProps } from "../shared/MetricTile";
import { formatCurrency, pluralize } from "../../utils/formatters";

interface LiveKpiGridProps {
  data: DashboardStats;
  mode: DashboardMode;
  permissions: DashboardPermissions;
  loading?: boolean;
}

export default function LiveKpiGrid({
  data,
  mode,
  permissions,
  loading = false,
}: LiveKpiGridProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="dash-panel p-5 h-[112px] animate-pulse bg-[#191715]" />
        ))}
      </div>
    );
  }

  const activeOrders = data.activeOrdersCount ?? 0;
  const reservations = data.reservationsToday ?? 0;
  const occupiedTables = data.tablesSummary?.occupied ?? 0;
  const totalTables = data.tablesSummary?.total ?? 0;
  const todaySales = data.todaySales ?? 0;
  const todayOrders = data.todayOrders ?? 0;
  const avgTime = data.avgOrderTimeMin;

  const tiles: MetricTileProps[] = [
    {
      label: "Comandas en marcha",
      value: String(activeOrders),
      context:
        activeOrders === 0
          ? "Sin pedidos pendientes"
          : `${data.barPendingItems ?? 0} en barra · ${data.kitchenPendingItems ?? 0} en cocina`,
      tone: activeOrders > 12 ? "warning" : activeOrders > 0 ? "success" : "neutral",
      icon: <ShoppingBag size={16} />,
    },
    {
      label: "Salón y reservas",
      value: totalTables > 0 ? `${occupiedTables}/${totalTables}` : String(reservations),
      context:
        totalTables > 0
          ? `${reservations > 0 ? `${pluralize(reservations, "reserva hoy", "reservas hoy")}` : "Sin reservas para hoy"}`
          : "Mesas sin configurar",
      tone: reservations > 0 || occupiedTables > 0 ? "info" : "neutral",
      icon: <Armchair size={16} />,
    },
  ];

  if (permissions.canViewSalesData) {
    tiles.push({
      label: "Caja de hoy",
      value: formatCurrency(todaySales),
      context:
        todayOrders > 0
          ? pluralize(todayOrders, "cuenta registrada hoy", "cuentas registradas hoy")
          : "Sin cobros registrados hoy",
      tone: todaySales > 0 ? "accent" : "neutral",
      trend: mode !== "simple" && todaySales > 0 ? data.trends?.salesPct : null,
      icon: <DollarSign size={16} />,
    });
  }

  tiles.push({
    label: "Ritmo de despacho",
    value: avgTime != null ? `${avgTime} min` : "Sin medir",
    context:
      avgTime == null
        ? "Se calcula al completar pedidos"
        : avgTime <= 12
          ? "Despacho ágil"
          : avgTime <= 20
            ? "Ritmo moderado"
            : "Demora elevada, revisar barra",
    tone:
      avgTime == null
        ? "neutral"
        : avgTime > 20
          ? "danger"
          : avgTime > 12
            ? "warning"
            : "success",
    icon: <Clock size={16} />,
  });

  const colsClass =
    tiles.length <= 3
      ? "grid-cols-1 sm:grid-cols-3"
      : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4";

  return (
    <div className={`grid ${colsClass} gap-3.5`}>
      {tiles.map((tile) => (
        <MetricTile key={tile.label} {...tile} />
      ))}
    </div>
  );
}
