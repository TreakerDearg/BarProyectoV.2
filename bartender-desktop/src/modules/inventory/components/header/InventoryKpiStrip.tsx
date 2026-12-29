import { AlertTriangle, Boxes, DollarSign, ShoppingCart } from "lucide-react";
import { formatCurrency } from "../../utils/inventoryHelpers";

interface InventoryKpiStripProps {
  total: number;
  empty: number;
  critical: number;
  low: number;
  totalValue: number;
  estimatedRestockCost: number;
}

export default function InventoryKpiStrip({
  total,
  empty,
  critical,
  low,
  totalValue,
  estimatedRestockCost,
}: InventoryKpiStripProps) {
  const urgent = empty + critical;

  const cards = [
    {
      label: "Total insumos",
      value: String(total),
      detail: `${low} en nivel bajo`,
      icon: Boxes,
      tone: "text-[var(--dash-text)]",
      iconCls:
        "bg-[var(--dash-surface-subtle)] border-[var(--dash-border)] text-[var(--dash-text-secondary)]",
    },
    {
      label: "Sin stock / Críticos",
      value: String(urgent),
      detail: `${empty} agotados · ${critical} críticos`,
      icon: AlertTriangle,
      tone:
        urgent > 0
          ? "text-[var(--dash-danger-text)]"
          : "text-[var(--dash-success-text)]",
      iconCls:
        urgent > 0
          ? "bg-[var(--dash-danger-tint)] border-[var(--dash-danger-border)] text-[var(--dash-danger-text)]"
          : "bg-[var(--dash-success-tint)] border-[var(--dash-success-border)] text-[var(--dash-success-text)]",
    },
    {
      label: "Valor en stock",
      value: formatCurrency(totalValue),
      detail: "Capital actual al costo",
      icon: DollarSign,
      tone: "text-[var(--dash-gold-text)]",
      iconCls:
        "bg-[var(--dash-gold-tint)] border-[var(--dash-gold-border)] text-[var(--dash-gold-text)]",
    },
    {
      label: "Reposición estimada",
      value: formatCurrency(estimatedRestockCost),
      detail: "Inversión para cubrir faltantes",
      icon: ShoppingCart,
      tone:
        estimatedRestockCost > 0
          ? "text-[var(--dash-accent-text)]"
          : "text-[var(--dash-text-muted)]",
      iconCls:
        "bg-[var(--dash-accent-tint)] border-[var(--dash-accent-border)] text-[var(--dash-accent-text)]",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="dash-panel p-4 flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="text-xs font-medium text-[var(--dash-text-muted)]">
                {card.label}
              </p>
              <p className={`mt-1 text-2xl font-bold dash-tabular truncate ${card.tone}`}>
                {card.value}
              </p>
              <p className="text-[11px] text-[var(--dash-text-muted)] mt-0.5 truncate">
                {card.detail}
              </p>
            </div>
            <span
              className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${card.iconCls}`}
            >
              <Icon size={18} />
            </span>
          </div>
        );
      })}
    </div>
  );
}
