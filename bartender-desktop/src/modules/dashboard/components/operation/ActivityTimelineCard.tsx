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
  reservation: { icon: <CalendarClock size={14} />, cls: "text-[var(--dash-info)]" },
  order: { icon: <ClipboardList size={14} />, cls: "text-[var(--dash-success)]" },
  discount: { icon: <Percent size={14} />, cls: "text-[var(--dash-warning)]" },
  inventory: { icon: <Package size={14} />, cls: "text-[var(--dash-danger)]" },
  system: { icon: <Activity size={14} />, cls: "text-[var(--dash-text-secondary)]" },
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
        <h3 className="text-base font-bold text-[var(--dash-text)]">Pulso en tiempo real</h3>
        <p className="text-xs text-[var(--dash-text-muted)] mt-0.5">
          Últimos movimientos de comandas, descuentos y salón
        </p>
      </div>

      {list.length === 0 ? (
        <SectionState
          status="empty"
          title="Sin movimientos recientes"
          description="Los eventos en vivo de pedidos, mesas y descuentos aparecerán aquí automáticamente."
          icon={<Activity size={20} />}
        />
      ) : (
        <ul className="divide-y divide-[var(--dash-border)] max-h-[240px] overflow-y-auto dash-scrollbar pr-1">
          {list.map((item) => {
            const meta = ICON_BY_TYPE[item.type] ?? ICON_BY_TYPE.system;
            return (
              <li key={item.id} className="flex items-start gap-3 py-2.5">
                <span className={`mt-0.5 flex-shrink-0 ${meta.cls}`} aria-hidden="true">
                  {meta.icon}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[var(--dash-text)] truncate">
                      {item.title}
                    </p>
                    <span className="text-xs text-[var(--dash-text-muted)] flex-shrink-0 dash-tabular">
                      {item.time}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--dash-text-muted)] truncate mt-0.5">
                    {item.desc}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
