import { Calendar, ExternalLink, Phone, Sparkles, Users } from "lucide-react";
import type { Table } from "../../types/table";
import { getReservationInfo } from "../../utils/tableFormatters";

interface TableReservationCardProps {
  table: Table;
  onViewReservation?: () => void;
}

function formatHour(iso?: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function TableReservationCard({
  table,
  onViewReservation,
}: TableReservationCardProps) {
  const res = getReservationInfo(table);
  if (!res.id && !res.startTime) return null;

  const startStr = formatHour(res.startTime);
  const endStr = formatHour(res.endTime);

  return (
    <div className="space-y-2.5 border-b border-[var(--dash-border)] pb-4">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--dash-accent-text)]">
          <Calendar className="h-3.5 w-3.5" />
          <span>Reserva asignada</span>
        </span>
        {res.isVIP && (
          <span className="inline-flex items-center gap-1 rounded border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--dash-gold-text)]">
            <Sparkles className="h-3 w-3" />
            VIP
          </span>
        )}
      </div>

      <div className="rounded-lg border border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] p-3 space-y-2">
        <div>
          <p className="text-sm font-bold text-[var(--dash-text)]">
            {res.customerName || "Cliente reservado"}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--dash-text-secondary)] dash-tabular">
            {startStr && (
              <span>
                {startStr}
                {endStr ? ` a ${endStr}` : ""}
              </span>
            )}
            {res.guests && (
              <span className="inline-flex items-center gap-1">
                <Users className="h-3 w-3" />
                {res.guests} {res.guests === 1 ? "comensal" : "comensales"}
              </span>
            )}
          </div>
        </div>

        {res.customerPhone && (
          <p className="inline-flex items-center gap-1.5 text-xs text-[var(--dash-text-muted)] dash-tabular">
            <Phone className="h-3 w-3" />
            {res.customerPhone}
          </p>
        )}

        {res.notes && (
          <p className="text-xs text-[var(--dash-text-secondary)] leading-relaxed">
            {res.notes}
          </p>
        )}

        {onViewReservation && res.id && (
          <button
            type="button"
            onClick={onViewReservation}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--dash-accent-text)] hover:underline"
          >
            <span>Abrir en Reservas</span>
            <ExternalLink className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  );
}
