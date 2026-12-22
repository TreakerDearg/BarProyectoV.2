import { DollarSign, Receipt, Percent, TrendingUp, Target } from "lucide-react";
import type { DashboardMode, DashboardStats } from "../../types/dashboard.types";
import type { DashboardPermissions } from "../../../../utils/permissions";
import { MetricTile, type MetricTileProps } from "../shared/MetricTile";
import { formatCurrency, pluralize } from "../../utils/formatters";
import SalesTrendChart from "./SalesTrendChart";
import HourlyDemandChart from "./HourlyDemandChart";
import VersusStyleCard from "./VersusStyleCard";
import PaymentMethodsCard from "./PaymentMethodsCard";
import CategoryRevenueBreakdown from "./CategoryRevenueBreakdown";
import TopProductsRank from "./TopProductsRank";

interface AnalyticsViewProps {
  data: DashboardStats;
  mode: DashboardMode;
  loading: boolean;
  permissions: DashboardPermissions;
}

export default function AnalyticsView({
  data,
  mode,
  loading,
  permissions,
}: AnalyticsViewProps) {
  const totalSales = data.periodSales ?? data.totalSales ?? 0;
  const totalOrders = data.totalOrders ?? 0;
  const avgTicket = data.avgTicket ?? 0;
  const discounts = data.discountsGiven ?? 0;
  const profitMargin = data.profitMargin;
  const completionRate = data.completionRate;

  const hasSales = totalOrders > 0 && totalSales > 0;
  const discountShare =
    totalSales > 0 ? Math.round((discounts / (totalSales + discounts)) * 100) : 0;

  const kpis: MetricTileProps[] = [
    {
      label: "Facturación del período",
      value: formatCurrency(totalSales),
      context:
        totalOrders > 0
          ? pluralize(totalOrders, "cuenta válida", "cuentas válidas")
          : "Sin ventas en el período",
      tone: hasSales ? "gold" : "neutral",
      trend: hasSales ? data.trends?.salesPct : null,
      icon: <DollarSign size={16} />,
    },
    {
      label: "Ticket promedio",
      value: avgTicket > 0 ? formatCurrency(avgTicket) : "Sin datos",
      context:
        data.avgItemsPerOrder != null && data.avgItemsPerOrder > 0
          ? `${data.avgItemsPerOrder} ítems promedio por cuenta`
          : "Se calcula con cuentas cerradas",
      tone: avgTicket > 0 ? "accent" : "neutral",
      trend: avgTicket > 0 ? data.trends?.ticketPct : null,
      icon: <Receipt size={16} />,
    },
  ];

  if (mode !== "simple") {
    kpis.push({
      label: "Descuentos otorgados",
      value: formatCurrency(discounts),
      context:
        discounts > 0
          ? `${discountShare}% sobre ventas brutas`
          : "Sin descuentos aplicados",
      tone: discountShare > 15 ? "warning" : "neutral",
      icon: <Percent size={16} />,
    });
  }

  if (permissions.canViewCostData && mode === "advanced") {
    kpis.push({
      label: "Margen bruto",
      value: hasSales && profitMargin != null ? `${profitMargin.toFixed(1)}%` : "Sin ventas",
      context: !hasSales
        ? "Requiere ventas con costo cargado"
        : (profitMargin ?? 0) >= 40
          ? "Rentabilidad saludable"
          : "Conviene revisar costos de receta",
      tone: !hasSales ? "neutral" : (profitMargin ?? 0) >= 40 ? "success" : "warning",
      trend: hasSales ? data.trends?.profitPct : null,
      icon: <TrendingUp size={16} />,
    });
  } else if (mode !== "simple") {
    kpis.push({
      label: "Órdenes completadas",
      value:
        totalOrders > 0 && completionRate != null
          ? `${completionRate.toFixed(0)}%`
          : "Sin datos",
      context:
        data.cancellationRate != null && data.cancellationRate > 0
          ? `${data.cancellationRate.toFixed(0)}% canceladas`
          : "Sin cancelaciones en el período",
      tone:
        totalOrders === 0
          ? "neutral"
          : (completionRate ?? 0) >= 90
            ? "success"
            : "warning",
      icon: <Target size={16} />,
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {kpis.map((k) => (
          <MetricTile key={k.label} {...k} />
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-8 space-y-4">
          <SalesTrendChart
            salesData={data.salesData}
            totalSales={totalSales}
            salesTrend={data.trends?.salesPct}
            loading={loading}
          />

          {mode !== "simple" && (
            <HourlyDemandChart
              peakHours={data.peakHours}
              peakHour={data.peakHour}
              loading={loading}
            />
          )}

          {mode === "advanced" && (
            <VersusStyleCard
              headToHead={data.versusStats?.headToHead ?? []}
              showProfit={permissions.canViewCostData}
            />
          )}

          {mode !== "simple" && (
            <TopProductsRank
              topDrinks={data.topDrinks}
              topFoods={data.topFoods}
              loading={loading}
              showRevenue={permissions.canViewSalesData}
            />
          )}
        </div>

        {mode !== "simple" && (
          <div className="xl:col-span-4 space-y-4">
            <PaymentMethodsCard payments={data.payments} />
            <CategoryRevenueBreakdown categories={data.revenueByCategory} />
          </div>
        )}
      </div>
    </div>
  );
}
