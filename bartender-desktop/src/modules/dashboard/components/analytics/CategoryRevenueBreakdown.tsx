import { Layers } from "lucide-react";
import { formatCurrency } from "../../utils/formatters";
import SectionState from "../shared/SectionState";

interface CategoryRevenueBreakdownProps {
  categories: Array<{ name: string; value: number }>;
}

const BAR_COLORS = ["#D98A2B", "#4A9D6B", "#5A92B8", "#B8B0A6"];

export default function CategoryRevenueBreakdown({ categories }: CategoryRevenueBreakdownProps) {
  const list = Array.isArray(categories) ? categories.filter((c) => c.value > 0) : [];
  const total = list.reduce((acc, c) => acc + c.value, 0);

  return (
    <section className="dash-panel p-5 space-y-4">
      <div>
        <h3 className="text-base font-bold text-[#F4EFEA]">¿Qué categorías generan más ingresos?</h3>
        <p className="text-xs text-[#91887E] mt-0.5">
          Participación de cada rubro en la facturación del período
        </p>
      </div>

      {list.length === 0 || total <= 0 ? (
        <SectionState
          status="empty"
          title="Sin ingresos por categoría"
          description="No se registraron ventas clasificadas en el rango seleccionado."
          icon={<Layers size={20} />}
        />
      ) : (
        <div className="space-y-3">
          {list.slice(0, 5).map((cat, idx) => {
            const pct = Math.round((cat.value / total) * 100);
            const color = BAR_COLORS[idx % BAR_COLORS.length];
            return (
              <div key={cat.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="capitalize text-[#B8B0A6] font-medium truncate pr-2">
                    {cat.name}
                  </span>
                  <span className="text-[#F4EFEA] font-semibold dash-tabular flex-shrink-0">
                    {formatCurrency(cat.value)}{" "}
                    <span className="text-xs text-[#91887E] font-normal">({pct}%)</span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#221F1C] overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${pct}%`, backgroundColor: color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
