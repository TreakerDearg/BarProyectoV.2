import { ArrowRight } from "lucide-react";
import type { TablesSummary } from "../../types/dashboard.types";

interface TableOccupancyCardProps {
  summary: TablesSummary;
  onNavigate: (path: string) => void;
}

export default function TableOccupancyCard({ summary, onNavigate }: TableOccupancyCardProps) {
  const total = summary?.total ?? 0;
  const occupied = summary?.occupied ?? 0;
  const reserved = summary?.reserved ?? 0;
  const available = summary?.available ?? 0;
  const maintenance = summary?.maintenance ?? 0;

  const occupancyPct = total > 0 ? Math.round((occupied / total) * 100) : 0;

  const rows = [
    { label: "Ocupadas", value: occupied, color: "#D98A2B" },
    { label: "Reservadas", value: reserved, color: "#5A92B8" },
    { label: "Disponibles", value: available, color: "#4A9D6B" },
    { label: "Mantenimiento", value: maintenance, color: "#D9534F" },
  ];

  return (
    <section className="dash-panel p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-[#F4EFEA]">Estado del salón</h3>
          <p className="text-xs text-[#91887E] mt-0.5 dash-tabular">
            {total > 0 ? `${occupancyPct}% ocupado (${occupied} de ${total} mesas)` : "Sin mesas cargadas"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("/tables")}
          className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1.5 rounded-md text-xs font-semibold text-[#B8B0A6] hover:text-[#F4EFEA] hover:bg-[#221F1C] transition-colors"
        >
          <span>Mapa de mesas</span>
          <ArrowRight size={13} aria-hidden="true" />
        </button>
      </div>

      {total > 0 && (
        <div className="h-2.5 rounded-full bg-[#221F1C] overflow-hidden flex">
          {rows.map((r) => {
            const w = (r.value / total) * 100;
            if (w <= 0) return null;
            return (
              <div
                key={r.label}
                style={{ width: `${w}%`, backgroundColor: r.color }}
                title={`${r.label}: ${r.value}`}
              />
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
        {rows.map((r) => (
          <div key={r.label} className="border-t border-[#2E2A26] pt-2.5">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: r.color }} aria-hidden="true" />
              <span className="text-xs text-[#91887E]">{r.label}</span>
            </div>
            <p className="text-xl font-bold text-[#F4EFEA] mt-1 dash-tabular">{r.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
