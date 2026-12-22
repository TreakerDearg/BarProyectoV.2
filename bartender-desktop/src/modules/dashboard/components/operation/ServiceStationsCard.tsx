import { ChefHat, GlassWater, ArrowRight } from "lucide-react";
import type { DashboardStats } from "../../types/dashboard.types";
import { pluralize } from "../../utils/formatters";

interface ServiceStationsCardProps {
  data: DashboardStats;
  onNavigate: (path: string) => void;
}

function getStationStatus(load: number) {
  if (load > 75) return { label: "Saturada", bar: "#D9534F", text: "text-[#EA7A77]" };
  if (load > 40) return { label: "En movimiento", bar: "#D98A2B", text: "text-[#E59D42]" };
  return { label: "Despejada", bar: "#4A9D6B", text: "text-[#6BC08D]" };
}

export default function ServiceStationsCard({ data, onNavigate }: ServiceStationsCardProps) {
  const barLoad = data.barLoad ?? 0;
  const kitchenLoad = data.kitchenLoad ?? 0;
  const barPending = data.barPendingItems ?? 0;
  const kitchenPending = data.kitchenPendingItems ?? 0;

  const stations = [
    {
      key: "bar",
      label: "Barra",
      icon: <GlassWater size={16} className="text-[#E59D42]" aria-hidden="true" />,
      load: barLoad,
      pending: barPending,
      status: getStationStatus(barLoad),
    },
    {
      key: "kitchen",
      label: "Cocina",
      icon: <ChefHat size={16} className="text-[#6BC08D]" aria-hidden="true" />,
      load: kitchenLoad,
      pending: kitchenPending,
      status: getStationStatus(kitchenLoad),
    },
  ];

  return (
    <section className="dash-panel p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-[#F4EFEA]">Carga de estaciones</h3>
          <p className="text-xs text-[#91887E] mt-0.5">
            Ítems pendientes o en preparación en barra y cocina
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("/orders")}
          className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1.5 rounded-md text-xs font-semibold text-[#B8B0A6] hover:text-[#F4EFEA] hover:bg-[#221F1C] transition-colors"
        >
          <span>Comandas</span>
          <ArrowRight size={13} aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
        {stations.map((st) => (
          <div
            key={st.key}
            className="dash-panel-inset px-4 py-3.5 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {st.icon}
                <span className="text-sm font-semibold text-[#F4EFEA]">{st.label}</span>
              </div>
              <span className={`text-xs font-semibold ${st.status.text}`}>
                {st.status.label}
              </span>
            </div>

            <div className="h-2 rounded-full bg-[#221F1C] overflow-hidden" role="progressbar" aria-valuenow={st.load} aria-valuemin={0} aria-valuemax={100} aria-label={`Carga de ${st.label}`}>
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${Math.min(st.load, 100)}%`, backgroundColor: st.status.bar }}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-[#91887E] dash-tabular">
              <span>{pluralize(st.pending, "ítem en cola", "ítems en cola")}</span>
              <span className="font-semibold text-[#B8B0A6]">{st.load}% capacidad</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
