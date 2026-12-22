import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Clock } from "lucide-react";
import type { PeakHourPoint } from "../../types/dashboard.types";
import SectionState from "../shared/SectionState";

interface HourlyDemandChartProps {
  peakHours: PeakHourPoint[];
  peakHour?: string | null;
  loading?: boolean;
}

function HourTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value?: number }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const count = payload[0]?.value ?? 0;
  return (
    <div className="rounded-lg bg-[#221F1C] border border-[#3F3A34] px-3 py-2 shadow-lg">
      <p className="text-xs font-semibold text-[#B8B0A6]">{label}</p>
      <p className="text-sm font-bold text-[#F4EFEA] dash-tabular">
        {count} {count === 1 ? "pedido" : "pedidos"}
      </p>
    </div>
  );
}

export default function HourlyDemandChart({
  peakHours,
  peakHour,
  loading = false,
}: HourlyDemandChartProps) {
  const safe = Array.isArray(peakHours) ? peakHours : [];
  const activeHours = safe.filter((h) => h.count > 0);
  const hasDemand = activeHours.length > 0;

  return (
    <section className="dash-panel p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-[#F4EFEA]">
            ¿En qué horario se concentra la demanda?
          </h3>
          <p className="text-xs text-[#91887E] mt-0.5 dash-tabular">
            {peakHour != null
              ? `Mayor movimiento alrededor de las ${String(peakHour).padStart(2, "0")}:00`
              : "Distribución de pedidos por franja horaria"}
          </p>
        </div>
      </div>

      {loading ? (
        <SectionState status="loading" title="Cargando horarios" description="" skeletonHeight="h-44" />
      ) : !hasDemand ? (
        <SectionState
          status="empty"
          title="Todavía no hay flujo horario registrado"
          description="A medida que ingresen pedidos podrás detectar tus horas pico para planificar turnos."
          icon={<Clock size={22} />}
        />
      ) : (
        <div className="h-48 min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={180}>
            <BarChart data={activeHours} margin={{ top: 6, right: 6, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2E2A26" vertical={false} />
              <XAxis
                dataKey="hour"
                tick={{ fill: "#91887E", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: "#91887E", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip content={<HourTooltip />} />
              <Bar dataKey="count" fill="#5A92B8" radius={[4, 4, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
