import { useState } from "react";
import { PackageCheck, ArrowRight } from "lucide-react";
import type { DashboardMode, InventoryCriticalItem } from "../../types/dashboard.types";
import SectionState from "../shared/SectionState";

interface RestockQueueListProps {
  items: InventoryCriticalItem[];
  totalCritical: number;
  mode: DashboardMode;
  loading?: boolean;
  onNavigate: (path: string) => void;
}

type SectorFilter = "all" | "bar" | "kitchen" | "general";

const SECTOR_LABEL: Record<SectorFilter, string> = {
  all: "Todos",
  bar: "Barra",
  kitchen: "Cocina",
  general: "Depósito",
};

export default function RestockQueueList({
  items,
  totalCritical,
  mode,
  loading = false,
  onNavigate,
}: RestockQueueListProps) {
  const [sector, setSector] = useState<SectorFilter>("all");

  const safeItems = Array.isArray(items) ? items : [];
  const filtered =
    sector === "all"
      ? safeItems
      : safeItems.filter((item) => (item.sector ?? "general") === sector);

  const visibleLimit = mode === "simple" ? 6 : mode === "medium" ? 10 : 24;
  const visible = filtered.slice(0, visibleLimit);

  return (
    <section className="dash-panel p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[#F4EFEA]">
            Lista de reposición prioritaria
          </h3>
          <p className="text-xs text-[#91887E] mt-0.5 dash-tabular">
            {totalCritical > 0
              ? `${totalCritical} insumos por debajo o en cero, ordenados por urgencia`
              : "Todos los insumos están cubiertos"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#151311] border border-[#2E2A26]" role="group" aria-label="Filtrar por sector">
            {(["all", "bar", "kitchen", "general"] as SectorFilter[]).map((key) => {
              const active = sector === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSector(key)}
                  className={`min-h-[32px] px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#221F1C] text-[#F4EFEA] border border-[#3F3A34]"
                      : "text-[#91887E] hover:text-[#F4EFEA] border border-transparent"
                  }`}
                >
                  {SECTOR_LABEL[key]}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onNavigate("/inventory")}
            className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded-lg bg-[#221F1C] border border-[#3F3A34] text-xs font-semibold text-[#F4EFEA] hover:border-[#D98A2B] transition-colors"
          >
            <span>Abrir inventario</span>
            <ArrowRight size={13} aria-hidden="true" />
          </button>
        </div>
      </div>

      {loading ? (
        <SectionState status="loading" title="Cargando inventario" description="" skeletonHeight="h-44" />
      ) : visible.length === 0 ? (
        <SectionState
          status="empty"
          title={
            sector === "all"
              ? "Sin faltantes ni alertas de stock"
              : `Sin alertas en ${SECTOR_LABEL[sector].toLowerCase()}`
          }
          description="No hay productos por reponer en esta categoría."
          icon={<PackageCheck size={22} />}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#2E2A26] text-xs font-semibold text-[#91887E]">
                <th className="py-2.5 pr-4">Producto</th>
                <th className="py-2.5 px-3">Sector</th>
                <th className="py-2.5 px-3 text-right">Stock actual</th>
                <th className="py-2.5 px-3 text-right">Mínimo</th>
                <th className="py-2.5 pl-3 text-right">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E2A26]">
              {visible.map((item) => {
                const isOut = item.stock <= 0;
                const unit = item.unit ?? "uds";
                const missing = Math.max(0, (item.minStock ?? 0) - item.stock);
                return (
                  <tr key={item._id} className="hover:bg-[#221F1C]/60 transition-colors">
                    <td className="py-3 pr-4 font-semibold text-[#F4EFEA]">
                      {item.name}
                    </td>
                    <td className="py-3 px-3 text-xs text-[#B8B0A6]">
                      {SECTOR_LABEL[(item.sector as SectorFilter) ?? "general"] ?? "Depósito"}
                    </td>
                    <td className={`py-3 px-3 text-right font-bold dash-tabular ${isOut ? "text-[#EA7A77]" : "text-[#E59D42]"}`}>
                      {item.stock} {unit}
                    </td>
                    <td className="py-3 px-3 text-right text-[#91887E] dash-tabular">
                      {item.minStock} {unit}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <span
                        className={`inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-md border dash-tabular ${
                          isOut
                            ? "bg-[#D9534F]/14 text-[#EA7A77] border-[#D9534F]/30"
                            : "bg-[#D98A2B]/14 text-[#E59D42] border-[#D98A2B]/30"
                        }`}
                      >
                        {isOut
                          ? "Agotado"
                          : missing > 0
                            ? `Faltan ${missing} ${unit}`
                            : "En mínimo"}
                      </span>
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
