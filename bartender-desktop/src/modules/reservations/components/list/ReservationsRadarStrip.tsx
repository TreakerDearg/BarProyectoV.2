import { Clock, Radar, Users } from "lucide-react";
import type { Reservation } from "../../types/reservation";
import {
  formatPersonName,
  formatReservationHour,
  getReservationId,
  getReservationTableLabel,
} from "../../utils/reservationFormatters";
import { getReservationArrivalTiming } from "../../utils/reservationTime";

interface ReservationsRadarStripProps {
  items: Reservation[];
  nowMs: number;
  selectedId: string | null;
  onSelect: (r: Reservation) => void;
}

export default function ReservationsRadarStrip({
  items,
  nowMs,
  selectedId,
  onSelect,
}: ReservationsRadarStripProps) {
  if (items.length === 0) return null;

  return (
    <div className="dash-panel p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--dash-gold-text)]">
          <Radar className="h-4 w-4" />
          <span>Llegadas previstas para hoy</span>
        </span>
        <span className="text-xs text-[var(--dash-text-muted)] dash-tabular">
          Próximas {items.length}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {items.slice(0, 4).map((r) => {
          const id = getReservationId(r);
          const timing = getReservationArrivalTiming(r.startTime, r.status, nowMs);
          const active = selectedId === id;

          const timingTone =
            timing.urgency === "late"
              ? "text-[var(--dash-danger-text)]"
              : timing.urgency === "grace"
                ? "text-[var(--dash-warning-text)]"
                : timing.urgency === "imminent"
                  ? "text-[var(--dash-success-text)]"
                  : "text-[var(--dash-text-muted)]";

          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(r)}
              className={`rounded-xl border p-3 text-left transition-colors ${
                active
                  ? "border-[var(--dash-accent)] bg-[var(--dash-accent-tint)]"
                  : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] hover:border-[var(--dash-border-strong)]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[var(--dash-text)] truncate">
                  {formatPersonName(r.customerName)}
                </p>
                <span className={`text-xs font-semibold shrink-0 dash-tabular ${timingTone}`}>
                  {timing.label}
                </span>
              </div>

              <div className="mt-1.5 flex items-center justify-between text-xs text-[var(--dash-text-muted)] dash-tabular">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {formatReservationHour(r.startTime)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {r.guests} · {getReservationTableLabel(r, false)}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
