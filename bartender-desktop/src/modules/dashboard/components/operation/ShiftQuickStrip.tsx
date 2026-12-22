import { ClipboardList, DollarSign, Armchair, CalendarCheck } from "lucide-react";
import type { DashboardStats } from "../../types/dashboard.types";
import type { DashboardPermissions } from "../../../../utils/permissions";
import { formatCurrency } from "../../utils/formatters";

interface ShiftQuickStripProps {
  data: DashboardStats;
  permissions: DashboardPermissions;
  loading?: boolean;
}

export default function ShiftQuickStrip({
  data,
  permissions,
  loading = false,
}: ShiftQuickStripProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="dash-panel px-4 py-3 h-[68px] animate-pulse" />
        ))}
      </div>
    );
  }

  const activeOrders = data.activeOrdersCount ?? 0;
  const maxLoad = Math.max(data.barLoad ?? 0, data.kitchenLoad ?? 0);
  const occupied = data.tablesSummary?.occupied ?? 0;
  const totalTables = data.tablesSummary?.total ?? 0;
  const reservations = data.reservationsToday ?? 0;

  const ordersTone =
    maxLoad > 75
      ? {
          iconBg: "bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)] border-[var(--dash-danger-border)]",
          valCls: "text-[var(--dash-danger-text)]",
        }
      : activeOrders > 0
        ? {
            iconBg: "bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)] border-[var(--dash-warning-border)]",
            valCls: "text-[var(--dash-warning-text)]",
          }
        : {
            iconBg: "bg-[var(--dash-success-tint)] text-[var(--dash-success-text)] border-[var(--dash-success-border)]",
            valCls: "text-[var(--dash-success-text)]",
          };

  const items = [
    {
      label: "Comandas activas",
      value: String(activeOrders),
      sub: activeOrders === 0 ? "Sin cola pendiente" : `${data.barPendingItems ?? 0} barra · ${data.kitchenPendingItems ?? 0} cocina`,
      icon: ClipboardList,
      ...ordersTone,
    },
    ...(permissions.canViewSalesData
      ? [
          {
            label: "Caja de hoy",
            value: formatCurrency(data.todaySales ?? 0),
            sub: `${data.todayOrders ?? 0} cuentas hoy`,
            icon: DollarSign,
            iconBg: "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border-[var(--dash-gold-border)]",
            valCls: "text-[var(--dash-gold-text)]",
          },
        ]
      : []),
    {
      label: "Salón ocupado",
      value: totalTables > 0 ? `${occupied}/${totalTables}` : "0",
      sub: totalTables > 0 ? `${data.tablesSummary?.available ?? 0} mesas libres` : "Sin mesas",
      icon: Armchair,
      iconBg: "bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)] border-[var(--dash-accent-border)]",
      valCls: "text-[var(--dash-accent-text)]",
    },
    {
      label: "Reservas de hoy",
      value: String(reservations),
      sub: reservations > 0 ? "Agenda en recepción" : "Sin reservas hoy",
      icon: CalendarCheck,
      iconBg: "bg-[var(--dash-success-tint)] text-[var(--dash-success-text)] border-[var(--dash-success-border)]",
      valCls: "text-[var(--dash-text)]",
    },
  ];

  const colsClass =
    items.length <= 3
      ? "grid-cols-1 sm:grid-cols-3"
      : "grid-cols-2 lg:grid-cols-4";

  return (
    <div className={`grid ${colsClass} gap-3`}>
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            className="dash-panel px-4 py-3 flex items-center gap-3 min-w-0"
          >
            <span
              className={`w-9 h-9 rounded-lg border flex items-center justify-center flex-shrink-0 ${item.iconBg}`}
              aria-hidden="true"
            >
              <Icon size={17} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-medium text-[var(--dash-text-muted)] truncate">
                  {item.label}
                </span>
                <span className={`text-lg font-bold dash-tabular leading-none ${item.valCls}`}>
                  {item.value}
                </span>
              </div>
              <p className="text-[11px] text-[var(--dash-text-muted)] truncate mt-1">
                {item.sub}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
