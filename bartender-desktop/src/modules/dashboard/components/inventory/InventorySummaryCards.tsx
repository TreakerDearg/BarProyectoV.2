import { PackageX, AlertTriangle, PackageCheck, DollarSign } from "lucide-react";
import type { DashboardMode, InventorySummary } from "../../types/dashboard.types";
import type { DashboardPermissions } from "../../../../utils/permissions";
import { MetricTile, type MetricTileProps } from "../shared/MetricTile";
import { formatCurrency, pluralize } from "../../utils/formatters";

interface InventorySummaryCardsProps {
  inventory: InventorySummary;
  mode: DashboardMode;
  permissions: DashboardPermissions;
  loading?: boolean;
}

export default function InventorySummaryCards({
  inventory,
  mode,
  permissions,
  loading = false,
}: InventorySummaryCardsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="dash-panel p-5 h-[112px] animate-pulse bg-[#191715]" />
        ))}
      </div>
    );
  }

  const outOfStock = inventory?.outOfStock ?? 0;
  const lowStock = inventory?.lowStock ?? 0;
  const optimalItems = inventory?.optimalItems ?? 0;
  const totalItems = inventory?.totalItems ?? 0;
  const stockValue = inventory?.stockValue ?? 0;

  const cards: MetricTileProps[] = [
    {
      label: "Sin stock",
      value: String(outOfStock),
      context:
        outOfStock > 0
          ? "Requieren reposición antes de vender"
          : "Sin productos agotados",
      tone: outOfStock > 0 ? "danger" : "success",
      icon: <PackageX size={16} />,
    },
    {
      label: "Por debajo del mínimo",
      value: String(lowStock),
      context:
        lowStock > 0
          ? "Aún disponibles, reponer pronto"
          : "Ninguno en zona baja",
      tone: lowStock > 0 ? "warning" : "neutral",
      icon: <AlertTriangle size={16} />,
    },
  ];

  if (mode !== "simple") {
    cards.push({
      label: "Stock saludable",
      value: totalItems > 0 ? `${optimalItems}/${totalItems}` : String(optimalItems),
      context: "Insumos por encima del mínimo",
      tone: "success",
      icon: <PackageCheck size={16} />,
    });
  }

  if (permissions.canViewCostData && mode === "advanced") {
    cards.push({
      label: "Capital en inventario",
      value: formatCurrency(stockValue),
      context:
        stockValue > 0
          ? `Valorizado sobre ${pluralize(totalItems, "insumo activo", "insumos activos")}`
          : "Cargá el costo unitario en inventario para valorizar",
      tone: stockValue > 0 ? "accent" : "neutral",
      icon: <DollarSign size={16} />,
    });
  }

  const colsClass =
    cards.length <= 2
      ? "grid-cols-1 sm:grid-cols-2"
      : cards.length === 3
        ? "grid-cols-1 sm:grid-cols-3"
        : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4";

  return (
    <div className={`grid ${colsClass} gap-3.5`}>
      {cards.map((c) => (
        <MetricTile key={c.label} {...c} />
      ))}
    </div>
  );
}
