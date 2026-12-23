import { AlertCircle, Calendar, Clock, Crown, MapPin, MessageSquare, Users } from "lucide-react";
import type { Reservation } from "../../types/reservation";
import {
  formatPersonName,
  formatReservationHour,
  formatReservationShortDate,
  getReservationTableLabel,
  RESERVATION_STATUS_META,
} from "../../utils/reservationFormatters";
import { getReservationArrivalTiming } from "../../utils/reservationTime";

interface ReservationCardProps {
  reservation: Reservation;
  selected: boolean;
  highlighted: boolean;
  nowMs: number;
  onSelect: () => void;
}

export default function ReservationCard({
  reservation,
  selected,
  highlighted,
  nowMs,
  onSelect,
}: ReservationCardProps) {
  const statusMeta = RESERVATION_STATUS_META[reservation.status] ?? RESERVATION_STATUS_META.pending;
  const timing = getReservationArrivalTiming(reservation.startTime, reservation.status, nowMs);
  const tableLabel = getReservationTableLabel(reservation);
  const hasDietary = Boolean(
    reservation.guestDietaryRestrictions?.some((g) => g.restrictions.length > 0)
  );

  const showTimingBanner = timing.urgency === "late" || timing.urgency === "expired";

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`dash-panel flex flex-col justify-between gap-3 p-4 text-left transition-colors ${
        selected
          ? "border-[var(--dash-accent)] bg-[var(--dash-accent-tint)]"
          : highlighted
            ? "border-[var(--dash-gold)]"
            : timing.urgency === "late"
              ? "border-[var(--dash-danger-border)] hover:border-[var(--dash-danger)]"
              : "border-[var(--dash-border)] hover:border-[var(--dash-border-strong)]"
      }`}
    >
      {/* Cabecera de alerta solo para retraso real u olvido histórico */}
      {showTimingBanner && (
        <div
          className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1 text-xs font-semibold dash-tabular ${
            timing.urgency === "late"
              ? "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]"
              : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{timing.urgency === "late" ? "Retraso en llegada" : "Turno pasado"}</span>
          </span>
          <span>{timing.label}</span>
        </div>
      )}

      {/* Fila principal: nombre y estado */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h3 className="text-sm sm:text-base font-bold text-[var(--dash-text)] truncate">
              {formatPersonName(reservation.customerName)}
            </h3>
            {reservation.isVIP && (
              <Crown
                className="h-3.5 w-3.5 shrink-0 text-[var(--dash-gold)]"
                aria-label="Cliente VIP"
              />
            )}
            {reservation.notes && (
              <MessageSquare
                className="h-3.5 w-3.5 shrink-0 text-[var(--dash-text-muted)]"
                aria-label="Tiene notas"
              />
            )}
          </div>
          <p className="mt-0.5 text-xs text-[var(--dash-text-muted)] dash-tabular">
            {reservation.customerPhone}
          </p>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold ${statusMeta.badgeClass}`}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: statusMeta.dotColor }}
          />
          {statusMeta.label}
        </span>
      </div>

      {/* Pie con fecha, horario, cubiertos y mesa */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-[var(--dash-border)] pt-2.5 text-xs text-[var(--dash-text-secondary)] dash-tabular">
        <span className="inline-flex items-center gap-1">
          <Calendar className="h-3.5 w-3.5 text-[var(--dash-text-muted)]" />
          {formatReservationShortDate(reservation.startTime)}
        </span>

        <span className="inline-flex items-center gap-1 font-semibold text-[var(--dash-text)]">
          <Clock className="h-3.5 w-3.5 text-[var(--dash-gold)]" />
          {formatReservationHour(reservation.startTime)}
        </span>

        <span className="inline-flex items-center gap-1">
          <Users className="h-3.5 w-3.5 text-[var(--dash-text-muted)]" />
          {reservation.guests} {reservation.guests === 1 ? "pers." : "pers."}
        </span>

        <span
          className={`inline-flex items-center gap-1 ml-auto font-medium ${
            tableLabel === "Sin mesa"
              ? "text-[var(--dash-warning-text)]"
              : "text-[var(--dash-text)]"
          }`}
        >
          <MapPin className="h-3.5 w-3.5 text-[var(--dash-text-muted)]" />
          {tableLabel}
        </span>
      </div>

      {hasDietary && (
        <span className="inline-flex w-fit items-center rounded border border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] px-2 py-0.5 text-[11px] font-medium text-[var(--dash-warning-text)]">
          Restricciones dietéticas indicadas
        </span>
      )}
    </button>
  );
}
