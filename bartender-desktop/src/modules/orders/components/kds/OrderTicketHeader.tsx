import { useEffect, useState } from "react";
import { AlertTriangle, Clock } from "lucide-react";
import type { Order } from "../../types/order";
import { formatElapsedDuration } from "../../utils/orderTime";
import { getOrderStationSummary, getTableDisplay } from "../../utils/orderFormatters";

interface OrderTicketHeaderProps {
  order: Order;
  readyCount: number;
  totalCount: number;
}

const STATION_BADGE: Record<"bar" | "kitchen" | "mixed", { label: string; className: string }> = {
  bar: {
    label: "Barra",
    className: "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border-[var(--dash-gold-border)]",
  },
  kitchen: {
    label: "Cocina",
    className: "bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)] border-[var(--dash-warning-border)]",
  },
  mixed: {
    label: "Barra + Cocina",
    className: "bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)] border-[var(--dash-accent-border)]",
  },
};

export default function OrderTicketHeader({
  order,
  readyCount,
  totalCount,
}: OrderTicketHeaderProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const isClosed = order.status === "completed" || order.status === "cancelled";

  useEffect(() => {
    if (isClosed) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [isClosed]);

  const tableInfo = getTableDisplay(order);
  const station = getOrderStationSummary(order);
  const stationBadge = STATION_BADGE[station];
  const elapsed = formatElapsedDuration(order.createdAt, nowMs);
  const progressPct = totalCount > 0 ? Math.round((readyCount / totalCount) * 100) : 0;

  const timerTone = isClosed || elapsed.isStale
    ? "bg-[var(--dash-surface-elevated)] text-[var(--dash-text-muted)] border-[var(--dash-border)]"
    : elapsed.urgency === "critical"
      ? "bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)] border-[var(--dash-danger-border)]"
      : elapsed.urgency === "warning"
        ? "bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)] border-[var(--dash-warning-border)]"
        : "bg-[var(--dash-success-tint)] text-[var(--dash-success-text)] border-[var(--dash-success-border)]";

  return (
    <div className="space-y-3 border-b border-[var(--dash-border)] pb-3.5">
      <div className="flex items-start justify-between gap-3">
        {/* Identificación de mesa / zona */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-sm font-bold text-[var(--dash-gold-text)] dash-tabular">
            {tableInfo.shortCode}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="text-base font-bold text-[var(--dash-text)] truncate">
                {tableInfo.title}
              </h3>
              {order.priority === "high" && !isClosed && (
                <span className="inline-flex items-center gap-1 rounded-md border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--dash-danger-text)]">
                  <AlertTriangle className="h-3 w-3" />
                  Urgente
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-[var(--dash-text-muted)]">
                {tableInfo.zoneLabel}
              </span>
              <span className="text-[var(--dash-border-strong)]">·</span>
              <span
                className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${stationBadge.className}`}
              >
                {stationBadge.label}
              </span>
            </div>
          </div>
        </div>

        {/* Reloj humano de espera */}
        <div
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold dash-tabular ${timerTone}`}
          title={elapsed.isStale ? "Comanda con más de 24 horas de antigüedad" : "Tiempo desde el ingreso"}
        >
          <Clock className="h-3.5 w-3.5" />
          <span>{elapsed.text}</span>
        </div>
      </div>

      {/* Progreso de preparación */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[var(--dash-text-muted)]">Avance de preparación</span>
          <span className="font-semibold text-[var(--dash-text-secondary)] dash-tabular">
            {readyCount}/{totalCount} listos
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--dash-surface-subtle)]">
          <div
            className="h-full rounded-full transition-[width] duration-200"
            style={{
              width: `${progressPct}%`,
              backgroundColor:
                progressPct === 100 ? "var(--dash-success)" : "var(--dash-accent)",
            }}
          />
        </div>
      </div>
    </div>
  );
}
