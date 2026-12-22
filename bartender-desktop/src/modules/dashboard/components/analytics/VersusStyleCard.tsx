import { Sparkles } from "lucide-react";
import type { VersusHeadToHeadItem } from "../../types/dashboard.types";
import { formatCurrency } from "../../utils/formatters";
import SectionState from "../shared/SectionState";

interface VersusStyleCardProps {
  headToHead: VersusHeadToHeadItem[];
  showProfit?: boolean;
}

export default function VersusStyleCard({
  headToHead,
  showProfit = true,
}: VersusStyleCardProps) {
  const rows = Array.isArray(headToHead) ? headToHead.slice(0, 5) : [];

  const authorCount = rows.filter((r) => r.type === "Autor").length;
  const classicCount = rows.filter((r) => r.type !== "Autor").length;

  return (
    <section className="dash-panel p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-[var(--dash-text)]">
            ¿Rinde más la coctelería de Autor o los Clásicos?
          </h3>
          <p className="text-xs text-[var(--dash-text-muted)] mt-0.5">
            Comparativa directa de los 5 cócteles líderes por volumen, ingreso y margen
          </p>
        </div>
        {rows.length > 0 && (
          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className="px-2.5 py-1 rounded-md bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)] dash-tabular">
              Autor: {authorCount}
            </span>
            <span className="px-2.5 py-1 rounded-md bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)] border border-[var(--dash-accent-border)] dash-tabular">
              Clásico: {classicCount}
            </span>
          </div>
        )}
      </div>

      {rows.length === 0 ? (
        <SectionState
          status="empty"
          title="Sin suficientes cócteles vendidos para comparar"
          description="Cuando haya ventas de bebidas de autor y clásicas en el período aparecerá el ranking comparativo aquí."
          icon={<Sparkles size={20} />}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--dash-border)] text-xs font-semibold text-[var(--dash-text-muted)]">
                <th className="py-2.5 pr-3">#</th>
                <th className="py-2.5 pr-4">Cóctel</th>
                <th className="py-2.5 px-3">Estilo</th>
                <th className="py-2.5 px-3 text-right">Uds</th>
                <th className="py-2.5 px-3 text-right">Ingresos</th>
                {showProfit && <th className="py-2.5 px-3 text-right">Margen</th>}
                <th className="py-2.5 pl-3 text-right">Peso</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--dash-border)]">
              {rows.map((item) => {
                const isAuthor = item.type === "Autor";
                return (
                  <tr
                    key={`${item.rank}-${item.name}`}
                    className="hover:bg-[var(--dash-surface-hover)] transition-colors"
                  >
                    <td className="py-2.5 pr-3 text-xs font-bold text-[var(--dash-text-muted)] dash-tabular">
                      {item.rank}
                    </td>
                    <td className="py-2.5 pr-4 font-semibold text-[var(--dash-text)] capitalize">
                      {item.name}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${
                          isAuthor
                            ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border-[var(--dash-gold-border)]"
                            : "bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)] border-[var(--dash-accent-border)]"
                        }`}
                      >
                        {item.type}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right text-[var(--dash-text)] font-semibold dash-tabular">
                      {item.sold}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[var(--dash-gold-text)] font-semibold dash-tabular">
                      {formatCurrency(item.revenue)}
                    </td>
                    {showProfit && (
                      <td className="py-2.5 px-3 text-right text-[var(--dash-success-text)] font-semibold dash-tabular">
                        {item.margin != null ? `${item.margin}%` : "--"}
                      </td>
                    )}
                    <td className="py-2.5 pl-3 text-right">
                      <div className="inline-flex items-center gap-2 justify-end">
                        <div className="w-16 h-1.5 rounded-full bg-[var(--dash-surface-subtle)] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.min(item.perf, 100)}%`,
                              backgroundColor: isAuthor
                                ? "var(--dash-gold)"
                                : "var(--dash-accent)",
                            }}
                          />
                        </div>
                        <span className="text-xs text-[var(--dash-text-muted)] w-9 text-right dash-tabular">
                          {item.perf}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
