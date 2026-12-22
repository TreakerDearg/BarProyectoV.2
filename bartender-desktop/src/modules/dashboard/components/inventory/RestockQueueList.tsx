import { useMemo, useState } from "react";
import { PackageCheck, ArrowRight, Search } from "lucide-react";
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
type UrgencyFilter = "all" | "out" | "low";

const SECTOR_LABEL: Record<SectorFilter, string> = {
  all: "Todos",
  bar: "Barra",
  kitchen: "Cocina",
  general: "Depósito",
};

const URGENCY_LABEL: Record<UrgencyFilter, string> = {
  all: "Todos",
  out: "Agotados",
  low: "Bajos",
};

export default function RestockQueueList({
  items,
  totalCritical,
  mode,
  loading = false,
  onNavigate,
}: RestockQueueListProps) {
  const [sector, setSector] = useState<SectorFilter>("all");
  const [urgency, setUrgency] = useState<UrgencyFilter>("all");
  const [search, setSearch] = useState("");

  const safeItems = useMemo(() => (Array.isArray(items) ? items : []), [items]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return safeItems.filter((item) => {
      const sectorMatch =
        sector === "all" || (item.sector ?? "general") === sector;
      const isOut = item.stock <= 0;
      const urgencyMatch =
        urgency === "all" || (urgency === "out" ? isOut : !isOut);
      const textMatch =
        !query || item.name.toLowerCase().includes(query);
      return sectorMatch && urgencyMatch && textMatch;
    });
  }, [safeItems, sector, urgency, search]);

  const visibleLimit = mode === "simple" ? 6 : mode === "medium" ? 12 : 24;
  const visible = filtered.slice(0, visibleLimit);

  return (
    <section className="dash-panel p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[var(--dash-text)]">
            Lista de reposición prioritaria
          </h3>
          <p className="text-xs text-[var(--dash-text-muted)] mt-0.5 dash-tabular">
            {totalCritical > 0
              ? `${totalCritical} insumos por debajo o en cero, ordenados por urgencia`
              : "Todos los insumos están cubiertos"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)] pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar insumo..."
              aria-label="Buscar insumo en reposición"
              className="h-9 w-44 sm:w-52 pl-8 pr-3 rounded-lg bg-[var(--dash-surface-subtle)] border border-[var(--dash-border-strong)] text-xs text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:border-[var(--dash-accent)]"
            />
          </div>

          <div
            className="flex items-center gap-1 p-1 rounded-lg bg-[var(--dash-surface-subtle)] border border-[var(--dash-border)]"
            role="group"
            aria-label="Filtrar por urgencia"
          >
            {(["all", "out", "low"] as UrgencyFilter[]).map((key) => {
              const active = urgency === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setUrgency(key)}
                  className={`min-h-[30px] px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                    active
                      ? key === "out"
                        ? "bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)] border border-[var(--dash-danger-border)]"
                        : key === "low"
                          ? "bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)] border border-[var(--dash-warning-border)]"
                          : "bg-[var(--dash-surface)] text-[var(--dash-accent-text)] border border-[var(--dash-border-strong)]"
                      : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
                  }`}
                >
                  {URGENCY_LABEL[key]}
                </button>
              );
            })}
          </div>

          <div
            className="flex items-center gap-1 p-1 rounded-lg bg-[var(--dash-surface-subtle)] border border-[var(--dash-border)]"
            role="group"
            aria-label="Filtrar por sector"
          >
            {(["all", "bar", "kitchen", "general"] as SectorFilter[]).map((key) => {
              const active = sector === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSector(key)}
                  className={`min-h-[30px] px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[var(--dash-surface)] text-[var(--dash-accent-text)] border border-[var(--dash-border-strong)]"
                      : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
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
            className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded-lg bg-[var(--dash-accent)] text-[var(--dash-on-accent)] text-xs font-semibold hover:bg-[var(--dash-accent-hover)] transition-colors"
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
            search.trim()
              ? `Sin coincidencias para "${search.trim()}"`
              : "Sin alertas con estos filtros"
          }
          description={
            search.trim()
              ? "Probá con otro nombre de insumo o limpiá el filtro de búsqueda."
              : "No hay productos por reponer en esta combinación de sector y estado."
          }
          icon={<PackageCheck size={22} />}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--dash-border)] text-xs font-semibold text-[var(--dash-text-muted)]">
                <th className="py-2.5 pr-4">Producto</th>
                <th className="py-2.5 px-3">Sector</th>
                <th className="py-2.5 px-3 text-right">Stock actual</th>
                <th className="py-2.5 px-3 text-right">Mínimo</th>
                <th className="py-2.5 pl-3 text-right">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--dash-border)]">
              {visible.map((item) => {
                const isOut = item.stock <= 0;
                const unit = item.unit ?? "uds";
                const missing = Math.max(0, (item.minStock ?? 0) - item.stock);
                return (
                  <tr
                    key={item._id}
                    className="hover:bg-[var(--dash-surface-hover)] transition-colors"
                  >
                    <td className="py-3 pr-4 font-semibold text-[var(--dash-text)]">
                      {item.name}
                    </td>
                    <td className="py-3 px-3 text-xs text-[var(--dash-text-secondary)]">
                      {SECTOR_LABEL[(item.sector as SectorFilter) ?? "general"] ?? "Depósito"}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-bold dash-tabular ${
                        isOut ? "text-[var(--dash-danger-text)]" : "text-[var(--dash-warning-text)]"
                      }`}
                    >
                      {item.stock} {unit}
                    </td>
                    <td className="py-3 px-3 text-right text-[var(--dash-text-muted)] dash-tabular">
                      {item.minStock} {unit}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <span
                        className={`inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-md border dash-tabular ${
                          isOut
                            ? "bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)] border-[var(--dash-danger-border)]"
                            : "bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)] border-[var(--dash-warning-border)]"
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
