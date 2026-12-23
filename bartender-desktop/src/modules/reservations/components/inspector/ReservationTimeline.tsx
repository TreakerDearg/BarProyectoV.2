import { format } from "date-fns";
import { es } from "date-fns/locale";
import type { Reservation } from "../../types/reservation";

interface ReservationTimelineProps {
  reservation: Reservation;
}

function formatStamp(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return format(d, "d MMM · HH:mm", { locale: es });
}

export default function ReservationTimeline({ reservation }: ReservationTimelineProps) {
  const milestones: Array<{ label: string; time: string; active: boolean; tone: string }> = [
    {
      label: "Registrada",
      time: formatStamp(reservation.createdAt) || "Sistema",
      active: true,
      tone: "var(--dash-text-muted)",
    },
    {
      label: "Horario reservado",
      time: formatStamp(reservation.startTime),
      active: true,
      tone: "var(--dash-gold)",
    },
  ];

  if (reservation.seatedAt) {
    milestones.push({
      label: "Sentados en mesa",
      time: formatStamp(reservation.seatedAt),
      active: true,
      tone: "var(--dash-success)",
    });
  }

  if (reservation.status === "completed") {
    milestones.push({
      label: "Visita finalizada",
      time: formatStamp(reservation.updatedAt) || "Completada",
      active: true,
      tone: "var(--dash-success)",
    });
  } else if (reservation.status === "cancelled" || reservation.status === "no-show") {
    milestones.push({
      label: reservation.status === "no-show" ? "Marcada como no asistió" : "Cancelada",
      time: formatStamp(reservation.cancelledAt || reservation.updatedAt),
      active: true,
      tone: "var(--dash-danger)",
    });
  }

  return (
    <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 space-y-2.5">
      <p className="text-[11px] font-medium text-[var(--dash-text-muted)]">
        Seguimiento de la visita
      </p>
      <div className="space-y-2">
        {milestones.map((item, idx) => (
          <div key={`${item.label}-${idx}`} className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: item.tone }}
              />
              <span className="text-[var(--dash-text-secondary)] truncate">{item.label}</span>
            </div>
            <span className="text-[11px] text-[var(--dash-text-muted)] tabular-nums shrink-0">
              {item.time}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
