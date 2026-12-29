import { AlertTriangle, BookOpen, DollarSign, Layers } from "lucide-react";
import type { InventoryItem } from "../../types/inventory";
import {
  STOCK_STATUS_META,
  computeInventoryAnalytics,
  formatCategoryLabel,
  formatCurrency,
  formatInventoryQty,
  getRecipeUsages,
  getStockStatus,
} from "../../utils/inventoryHelpers";

interface InventoryAnalyticsPanelProps {
  items: InventoryItem[];
  onAdjust: (item: InventoryItem) => void;
}

export default function InventoryAnalyticsPanel({
  items,
  onAdjust,
}: InventoryAnalyticsPanelProps) {
  const data = computeInventoryAnalytics(items);
  const total = Math.max(data.total, 1);

  const segments = [
    { label: "Sin stock", count: data.empty, cls: "bg-[var(--dash-danger)]", text: "text-[var(--dash-danger-text)]" },
    { label: "Críticos", count: data.critical, cls: "bg-[var(--dash-danger)]/70", text: "text-[var(--dash-danger-text)]" },
    { label: "Bajos", count: data.low, cls: "bg-[var(--dash-gold)]", text: "text-[var(--dash-gold-text)]" },
    { label: "Óptimos", count: data.optimal, cls: "bg-[var(--dash-success)]", text: "text-[var(--dash-success-text)]" },
  ];

  const sectors = [
    { id: "bar", label: "Barra", value: data.valueBySector.bar, count: data.countBySector.bar },
    { id: "kitchen", label: "Cocina", value: data.valueBySector.kitchen, count: data.countBySector.kitchen },
    { id: "general", label: "General", value: data.valueBySector.general, count: data.countBySector.general },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* 1. Salud por SKU (sin mezclar unidades) */}
      <section className="dash-panel p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[var(--dash-text)]">
              Salud del inventario por SKU
            </h2>
            <p className="text-xs text-[var(--dash-text-muted)] mt-0.5">
              Conteo de insumos según estado real sin mezclar ml, g y unidades.
            </p>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
              data.empty + data.critical > 0
                ? "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]"
                : data.low > 0
                  ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                  : "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
            }`}
          >
            {data.empty + data.critical > 0
              ? "Atención urgente"
              : data.low > 0
                ? "Revisar bajos"
                : "Saludable"}
          </span>
        </div>

        {/* Barra segmentada */}
        <div className="h-3 rounded-full overflow-hidden flex bg-[var(--dash-surface-subtle)] border border-[var(--dash-border)]">
          {segments.map((seg) =>
            seg.count > 0 ? (
              <div
                key={seg.label}
                className={seg.cls}
                style={{ width: `${(seg.count / total) * 100}%` }}
                title={`${seg.label}: ${seg.count}`}
              />
            ) : null
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {segments.map((seg) => (
            <div
              key={seg.label}
              className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3"
            >
              <p className="text-[11px] text-[var(--dash-text-muted)]">{seg.label}</p>
              <p className={`text-xl font-bold dash-tabular mt-0.5 ${seg.text}`}>
                {seg.count}
              </p>
              <p className="text-[10px] text-[var(--dash-text-muted)] dash-tabular">
                {Math.round((seg.count / total) * 100)}% del total
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Valorización económica */}
      <section className="dash-panel p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[var(--dash-text)]">
              Valorización económica
            </h2>
            <p className="text-xs text-[var(--dash-text-muted)] mt-0.5">
              Capital inmovilizado al costo y reposición estimada.
            </p>
          </div>
          <DollarSign size={16} className="text-[var(--dash-gold-text)] shrink-0" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] p-3.5">
            <p className="text-[11px] text-[var(--dash-gold-text)]">
              Capital en stock
            </p>
            <p className="text-2xl font-bold text-[var(--dash-text)] dash-tabular mt-1">
              {formatCurrency(data.totalValue)}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3.5">
            <p className="text-[11px] text-[var(--dash-text-muted)]">
              Costo reposición
            </p>
            <p className="text-2xl font-bold text-[var(--dash-accent-text)] dash-tabular mt-1">
              {formatCurrency(data.estimatedRestockCost)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {sectors.map((s) => (
            <div
              key={s.id}
              className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-2.5"
            >
              <p className="text-[11px] font-medium text-[var(--dash-text)]">
                {s.label}
              </p>
              <p className="text-sm font-bold text-[var(--dash-text)] dash-tabular mt-0.5">
                {formatCurrency(s.value)}
              </p>
              <p className="text-[10px] text-[var(--dash-text-muted)] dash-tabular">
                {s.count} insumos
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Urgentes con mayor impacto en recetas */}
      <section className="dash-panel p-5 space-y-3">
        <div className="flex items-center gap-2">
          <AlertTriangle size={15} className="text-[var(--dash-danger-text)]" />
          <h2 className="text-sm font-semibold text-[var(--dash-text)]">
            Urgentes con mayor impacto en carta
          </h2>
        </div>

        {data.urgentByImpact.length === 0 ? (
          <p className="text-xs text-[var(--dash-text-muted)] py-6 text-center">
            No hay insumos urgentes en este momento.
          </p>
        ) : (
          <div className="space-y-2">
            {data.urgentByImpact.map((item) => {
              const status = getStockStatus(item);
              const meta = STOCK_STATUS_META[status];
              const usages = getRecipeUsages(item);
              return (
                <div
                  key={item._id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-[var(--dash-text)] truncate">
                        {item.name}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-medium border ${meta.badgeCls}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[var(--dash-text-muted)] dash-tabular">
                      <span>
                        {formatInventoryQty(item.stock, item.unit)} / mín{" "}
                        {formatInventoryQty(item.minStock, item.unit)}
                      </span>
                      {usages.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-[var(--dash-accent-text)]">
                          <BookOpen size={10} />
                          {usages.length} receta{usages.length === 1 ? "" : "s"}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAdjust(item)}
                    className="h-7 px-2.5 rounded-lg text-[11px] font-semibold border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] shrink-0"
                  >
                    Reponer
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Distribución por categorías */}
      <section className="dash-panel p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers size={15} className="text-[var(--dash-gold-text)]" />
            <h2 className="text-sm font-semibold text-[var(--dash-text)]">
              Distribución por categorías
            </h2>
          </div>
          <span className="text-[11px] text-[var(--dash-text-muted)] dash-tabular">
            {data.categories.length} categorías
          </span>
        </div>

        <div className="space-y-2.5">
          {data.categories.slice(0, 8).map((cat) => {
            const pct = Math.round((cat.count / total) * 100);
            return (
              <div key={cat.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-medium text-[var(--dash-text)] truncate">
                    {formatCategoryLabel(cat.name)}
                  </span>
                  <span className="text-[11px] text-[var(--dash-text-muted)] dash-tabular shrink-0">
                    {cat.count} ({pct}%) · {formatCurrency(cat.value)}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--dash-surface-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--dash-gold)]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
