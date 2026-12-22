import { useEffect, useState } from "react";
import { BellRing, Calendar, Clock, KeyRound, Lock, Users, UtensilsCrossed } from "lucide-react";
import type { Table } from "../../types/table";
import {
  formatCurrency,
  formatMaintenanceRemaining,
  formatOpenDuration,
  getReservationInfo,
  getTableFinancials,
  getZoneLabel,
  resolveTableVisualState,
} from "../../utils/tableFormatters";

interface TableGridCardProps {
  table: Table;
  selected: boolean;
  onSelect: () => void;
}

export default function TableGridCard({ table, selected, onSelect }: TableGridCardProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const needsTick =
    (table.status === "occupied" && Boolean(table.openedAt)) ||
    (table.status === "maintenance" && Boolean(table.maintenanceUntil));

  useEffect(() => {
    if (!needsTick) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, [needsTick]);

  const visual = resolveTableVisualState(table);
  const { totalAmount, totalItems, balanceDue, totalPaid } = getTableFinancials(table);
  const zoneLabel = getZoneLabel(table.location);
  const reservation = table.status === "reserved" ? getReservationInfo(table) : null;
  const openDuration =
    table.status === "occupied" ? formatOpenDuration(table.openedAt, nowMs) : "";
  const maintenanceTime =
    table.status === "maintenance"
      ? formatMaintenanceRemaining(table.maintenanceUntil, nowMs)
      : "";

  const resTime = reservation?.startTime
    ? new Date(reservation.startTime).toLocaleTimeString("es-AR", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`dash-panel flex flex-col justify-between gap-3.5 p-4 text-left transition-colors min-h-[164px] ${
        selected
          ? "border-[var(--dash-accent)] bg-[var(--dash-accent-tint)]"
          : visual.cardClass
      }`}
    >
      {/* Cabecera: número, zona y reloj */}
      <div className="flex w-full items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold tracking-tight text-[var(--dash-text)] dash-tabular">
              #{String(table.number).padStart(2, "0")}
            </span>
            <span className="text-xs font-medium text-[var(--dash-text-muted)]">
              {zoneLabel}
            </span>
          </div>
          <p className="mt-1 inline-flex items-center gap-1 text-xs text-[var(--dash-text-muted)] dash-tabular">
            <Users className="h-3.5 w-3.5 shrink-0" />
            <span>
              {table.capacity} {table.capacity === 1 ? "persona" : "personas"}
            </span>
          </p>
        </div>

        {/* Indicador temporal según estado */}
        {openDuration && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--dash-text-secondary)] dash-tabular">
            <Clock className="h-3 w-3" />
            {openDuration}
          </span>
        )}
        {table.status === "reserved" && resTime && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] px-2 py-0.5 text-xs font-semibold text-[var(--dash-accent-text)] dash-tabular">
            <Calendar className="h-3 w-3" />
            {resTime}
          </span>
        )}
        {table.status === "maintenance" && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] px-2 py-0.5 text-xs font-medium text-[var(--dash-danger-text)] dash-tabular">
            <Lock className="h-3 w-3" />
            {maintenanceTime}
          </span>
        )}
      </div>

      {/* Estado semántico + contexto real */}
      <div className="space-y-2 w-full">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold ${visual.badgeClass}`}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: visual.dotColor }}
            />
            {visual.label}
          </span>

          {(table.readyItemsCount ?? 0) > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--dash-success-text)] dash-tabular">
              <BellRing className="h-3 w-3" />
              {table.readyItemsCount} {table.readyItemsCount === 1 ? "listo" : "listos"}
            </span>
          )}
        </div>

        {/* Detalle de reserva */}
        {reservation && (
          <div className="rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-2.5 py-1.5 text-xs">
            <p className="font-semibold text-[var(--dash-text)] truncate">
              {reservation.customerName || "Reserva confirmada"}
              {reservation.isVIP ? " · VIP" : ""}
            </p>
            {reservation.guests && (
              <p className="text-[11px] text-[var(--dash-text-muted)] dash-tabular">
                {reservation.guests} {reservation.guests === 1 ? "comensal" : "comensales"}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Pie operativo (solo ocupada o con tags relevantes) */}
      {table.status === "occupied" ? (
        <div className="flex w-full items-center justify-between gap-2 border-t border-[var(--dash-border)] pt-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 text-xs text-[var(--dash-text-muted)] dash-tabular">
              <UtensilsCrossed className="h-3 w-3" />
              {totalItems} {totalItems === 1 ? "ítem" : "ítems"}
            </span>
            {table.tableCode && (
              <span className="inline-flex items-center gap-1 rounded bg-[var(--dash-gold-tint)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--dash-gold-text)] dash-tabular">
                <KeyRound className="h-2.5 w-2.5" />
                {table.tableCode}
              </span>
            )}
          </div>

          <div className="text-right dash-tabular">
            <span className="text-sm font-bold text-[var(--dash-text)]">
              {formatCurrency(totalAmount)}
            </span>
            {totalPaid > 0 && balanceDue > 0.01 && (
              <span className="block text-[11px] text-[var(--dash-accent-text)]">
                Resta {formatCurrency(balanceDue)}
              </span>
            )}
          </div>
        </div>
      ) : (
        <div className="flex w-full items-center justify-between border-t border-[var(--dash-border)] pt-2.5 text-xs text-[var(--dash-text-muted)]">
          <span>{table.tags?.length ? `${table.tags.length} etiqueta(s)` : "Sin sesión activa"}</span>
          <span className="font-medium text-[var(--dash-text-secondary)]">
            {table.status === "available"
              ? "Abrir →"
              : table.status === "reserved"
                ? "Gestionar →"
                : "Detalle →"}
          </span>
        </div>
      )}
    </button>
  );
}
