import {
  Calendar,
  Clock,
  Users,
  MapPin,
  Phone,
  Mail,
  DollarSign,
  Crown,
  StickyNote,
  ExternalLink,
  AlertCircle,
} from "lucide-react";
import type { Reservation } from "../../types/reservation";
import {
  RESERVATION_STATUS_META,
  formatPersonName,
  formatReservationFullDate,
  formatReservationHour,
  getReservationTableId,
  getReservationTableLabel,
} from "../../utils/reservationFormatters";
import { getReservationArrivalTiming } from "../../utils/reservationTime";

interface ReservationOverviewProps {
  reservation: Reservation;
  nowMs: number;
  onNavigateToTable?: (tableId: string) => void;
}

export default function ReservationOverview({
  reservation,
  nowMs,
  onNavigateToTable,
}: ReservationOverviewProps) {
  const statusMeta = RESERVATION_STATUS_META[reservation.status] || RESERVATION_STATUS_META.pending;
  const timing = getReservationArrivalTiming(reservation.startTime, reservation.status, nowMs);
  const tableId = getReservationTableId(reservation);
  const tableLabel = getReservationTableLabel(reservation, true);
  const deposit = Number(reservation.deposit || 0);

  return (
    <div className="space-y-4">
      {/* Encabezado de cliente y estado */}
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-[var(--dash-text)] tracking-tight truncate">
                {formatPersonName(reservation.customerName)}
              </h2>
              {reservation.isVIP && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]">
                  <Crown size={11} />
                  VIP
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--dash-text-muted)] mt-0.5">
              {formatReservationFullDate(reservation.startTime)}
            </p>
          </div>

          <span
            className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${statusMeta.badgeClass}`}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: statusMeta.dotColor }}
            />
            {statusMeta.label}
          </span>
        </div>

        {/* Estado temporal operativo */}
        {timing.urgency !== "none" && timing.label && (
          <div
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border ${
              timing.urgency === "late"
                ? "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]"
                : timing.urgency === "expired"
                ? "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
                : timing.urgency === "imminent" || timing.urgency === "grace"
                ? "border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)]"
                : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]"
            }`}
          >
            <AlertCircle size={14} className="shrink-0" />
            <span className="tabular-nums">{timing.label}</span>
          </div>
        )}
      </div>

      {/* Datos principales */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--dash-text-muted)]">
            <Clock size={12} />
            <span>Horario</span>
          </div>
          <p className="mt-1 text-sm font-semibold text-[var(--dash-text)] tabular-nums">
            {formatReservationHour(reservation.startTime)}
          </p>
          <p className="text-[11px] text-[var(--dash-text-muted)] tabular-nums">
            Hasta {formatReservationHour(reservation.endTime)}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--dash-text-muted)]">
            <Users size={12} />
            <span>Comensales</span>
          </div>
          <p className="mt-1 text-sm font-semibold text-[var(--dash-text)] tabular-nums">
            {reservation.guests} {reservation.guests === 1 ? "persona" : "personas"}
          </p>
          <p className="text-[11px] text-[var(--dash-text-muted)]">
            Origen: {reservation.source === "web" ? "Web" : reservation.source === "app" ? "App" : "Recepción"}
          </p>
        </div>

        <div className="col-span-2 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--dash-text-muted)]">
              <MapPin size={12} />
              <span>Mesa asignada</span>
            </div>
            <p
              className={`mt-1 text-sm font-semibold truncate ${
                tableId ? "text-[var(--dash-text)]" : "text-[var(--dash-warning-text)]"
              }`}
            >
              {tableLabel}
            </p>
          </div>
          {tableId && onNavigateToTable && (
            <button
              type="button"
              onClick={() => onNavigateToTable(tableId)}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] hover:border-[var(--dash-gold-border)] transition-colors"
            >
              Ver mesa
              <ExternalLink size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Contacto y seña */}
      <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 text-[var(--dash-text-muted)]">
            <Phone size={12} />
            Teléfono
          </span>
          <span className="font-medium text-[var(--dash-text)] tabular-nums select-all">
            {reservation.customerPhone || "Sin teléfono"}
          </span>
        </div>

        {reservation.customerEmail && (
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 text-[var(--dash-text-muted)]">
              <Mail size={12} />
              Email
            </span>
            <span className="font-medium text-[var(--dash-text)] truncate max-w-[200px] select-all">
              {reservation.customerEmail}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 text-xs pt-1 border-t border-[var(--dash-border)]">
          <span className="inline-flex items-center gap-1.5 text-[var(--dash-text-muted)]">
            <DollarSign size={12} />
            Seña / Depósito
          </span>
          <span
            className={`font-semibold tabular-nums ${
              deposit > 0 ? "text-[var(--dash-success-text)]" : "text-[var(--dash-text-muted)]"
            }`}
          >
            {deposit > 0 ? `$${deposit.toLocaleString("es-AR")}` : "Sin seña"}
          </span>
        </div>
      </div>

      {/* Notas operativas */}
      {reservation.notes && (
        <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--dash-text-muted)]">
            <StickyNote size={12} />
            <span>Notas de la reserva</span>
          </div>
          <p className="text-xs text-[var(--dash-text-secondary)] leading-relaxed whitespace-pre-wrap">
            {reservation.notes}
          </p>
        </div>
      )}

      {/* Fecha de referencia rápida si aplica */}
      {reservation.dayKey && (
        <div className="hidden">
          <Calendar size={12} />
        </div>
      )}
    </div>
  );
}
