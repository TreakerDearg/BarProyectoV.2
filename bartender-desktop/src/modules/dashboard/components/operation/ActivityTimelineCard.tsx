import { CalendarClock, ClipboardList, Percent, Package, Activity } from "lucide-react";
import type { LiveActivityItem } from "../../store/dashboardStore";
import type { UpcomingReservation } from "../../types/dashboard.types";
import { formatTime } from "../../utils/formatters";
import SectionState from "../shared/SectionState";

interface ActivityTimelineCardProps {
  activities: LiveActivityItem[];
  reservations: UpcomingReservation[];
}

const ICON_BY_TYPE: Record<LiveActivityItem["type"], { icon: React.ReactNode; cls: string }> = {
  reservation: { icon: <CalendarClock size={14} />, cls: "text-[#7EB3D6]" },
  order: { icon: <ClipboardList size={14} />, cls: "text-[#6BC08D]" },
  discount: { icon: <Percent size={14} />, cls: "text-[#E59D42]" },
  inventory: { icon: <Package size={14} />, cls: "text-[#EA7A77]" },
  system: { icon: <Activity size={14} />, cls: "text-[#B8B0A6]" },
};

export default function ActivityTimelineCard({
  activities,
  reservations,
}: ActivityTimelineCardProps) {
  let list = activities;

  if (list.length === 0 && reservations.length > 0) {
    list = reservations.map((res, idx) => ({
      id: `res-fallback-${res.id ?? idx}`,
      title: res.isVIP ? "Reserva VIP" : "Reserva de hoy",
      desc: `${res.name || "Cliente"} · ${res.partySize ?? "?"} personas${res.tableNumber ? ` · Mesa ${res.tableNumber}` : ""}`,
      time: formatTime(res.startTime),
      type: "reservation",
    }));
  }

  return (
    <section className="dash-panel p-5 space-y-3">
      <div>
        <h3 className="text-base font-bold text-[#F4EFEA]">Actividad y reservas</h3>
        <p className="text-xs text-[#91887E] mt-0.5">
          Últimos eventos del servicio y mesas reservadas para hoy
        </p>
      </div>

      {list.length === 0 ? (
        <SectionState
          status="empty"
          title="Sin eventos recientes"
          description="Las reservas del día, descuentos y comandas aparecerán aquí en tiempo real."
          icon={<Activity size={20} />}
        />
      ) : (
        <ul className="divide-y divide-[#2E2A26] max-h-[260px] overflow-y-auto dash-scrollbar pr-1">
          {list.map((item) => {
            const meta = ICON_BY_TYPE[item.type] ?? ICON_BY_TYPE.system;
            return (
              <li key={item.id} className="flex items-start gap-3 py-2.5">
                <span className={`mt-0.5 flex-shrink-0 ${meta.cls}`} aria-hidden="true">
                  {meta.icon}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#F4EFEA] truncate">{item.title}</p>
                    <span className="text-xs text-[#91887E] flex-shrink-0 dash-tabular">
                      {item.time}
                    </span>
                  </div>
                  <p className="text-xs text-[#91887E] truncate mt-0.5">{item.desc}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
