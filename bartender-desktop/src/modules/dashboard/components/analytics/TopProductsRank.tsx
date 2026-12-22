import { GlassWater, ChefHat } from "lucide-react";
import type { TopProduct } from "../../types/dashboard.types";
import { formatCurrency } from "../../utils/formatters";
import SectionState from "../shared/SectionState";

interface TopProductsRankProps {
  topDrinks: TopProduct[];
  topFoods: TopProduct[];
  loading?: boolean;
  showRevenue?: boolean;
}

function RankColumn({
  title,
  items,
  icon,
  barColor,
  loading,
  showRevenue,
}: {
  title: string;
  items: TopProduct[];
  icon: React.ReactNode;
  barColor: string;
  loading?: boolean;
  showRevenue?: boolean;
}) {
  const safe = Array.isArray(items) ? items.slice(0, 5) : [];
  const maxQty = safe[0]?.qty || 1;

  return (
    <section className="dash-panel p-5 space-y-4 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span aria-hidden="true">{icon}</span>
          <h3 className="text-base font-bold text-[var(--dash-text)]">{title}</h3>
        </div>
        <span className="text-xs text-[var(--dash-text-muted)]">Unidades vendidas</span>
      </div>

      {loading ? (
        <SectionState status="loading" title={`Cargando ${title}`} description="" skeletonHeight="h-36" />
      ) : safe.length === 0 ? (
        <SectionState
          status="empty"
          title="Sin ventas en el período"
          description="Los productos más pedidos aparecerán aquí ordenados por volumen."
          icon={icon}
        />
      ) : (
        <ol className="space-y-3">
          {safe.map((p, idx) => {
            const pct = Math.round((p.qty / maxQty) * 100);
            return (
              <li key={p.name} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 text-xs font-bold text-[var(--dash-text-muted)] dash-tabular">
                      {idx + 1}.
                    </span>
                    <span className="font-semibold text-[var(--dash-text)] capitalize truncate">
                      {p.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 flex-shrink-0 dash-tabular">
                    {showRevenue && (
                      <span className="text-xs text-[var(--dash-text-muted)]">
                        {formatCurrency(p.revenue)}
                      </span>
                    )}
                    <span className="text-sm font-bold text-[var(--dash-text)]">{p.qty}</span>
                  </div>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--dash-surface-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: idx === 0 ? barColor : "var(--dash-border-strong)",
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

export default function TopProductsRank({
  topDrinks,
  topFoods,
  loading = false,
  showRevenue = true,
}: TopProductsRankProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <RankColumn
        title="Bebidas más pedidas"
        items={topDrinks}
        icon={<GlassWater size={17} className="text-[var(--dash-accent)]" />}
        barColor="var(--dash-accent)"
        loading={loading}
        showRevenue={showRevenue}
      />
      <RankColumn
        title="Platos más pedidos"
        items={topFoods}
        icon={<ChefHat size={17} className="text-[var(--dash-success)]" />}
        barColor="var(--dash-success)"
        loading={loading}
        showRevenue={showRevenue}
      />
    </div>
  );
}
