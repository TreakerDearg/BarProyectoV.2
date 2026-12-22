import { CalendarCheck, Crown, Utensils, ArrowRight } from "lucide-react";
import type { UpcomingReservation } from "../../types/dashboard.types";
import { formatTime, pluralize } from "../../utils/formatters";
import SectionState from "../shared/SectionState";

interface ReservationsAgendaCardProps {
  reservations: UpcomingReservation[];
  totalToday: number;
  loading?: boolean;
  onNavigate: (path: string) => void;
}

const SOURCE_LABEL: Record<string, string> = {
  web: "Web",
  app: "App",
  admin: "Recepción",
};

const STATUS_STYLE: Record<string, { label: string; cls: string }> = {
  seated: {
    label: "En mesa",
    cls: "bg-[var(--dash-success-tint)] text-[var(--dash-success-text)] border-[var(--dash-success-border)]",
  },
  confirmed: {
    label: "Confirmada",
    cls: "bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)] border-[var(--dash-accent-border)]",
  },
  pending: {
    label: "Pendiente",
    cls: "bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)] border-[var(--dash-warning-border)]",
  },
  completed: {
    label: "Finalizada",
    cls: "bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] border-[var(--dash-border)]",
  },
};

export default function ReservationsAgendaCard({
  reservations,
  totalToday,
  loading = false,
  onNavigate,
}: ReservationsAgendaCardProps) {
  const list = Array.isArray(reservations) ? reservations : [];

  return (
    <section className="dash-panel p-5 flex flex-col gap-4 h-full">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-[var(--dash-text)]">
            Agenda de recepción hoy
          </h3>
          <p className="text-xs text-[var(--dash-text-muted)] mt-0.5 dash-tabular">
            {totalToday > 0
              ? `${pluralize(totalToday, "reserva prevista", "reservas previstas")} para hoy`
              : "Sin reservas registradas para hoy"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate("/reservations")}
          className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-md text-xs font-semibold text-[var(--dash-accent-text)] hover:bg-[var(--dash-surface-hover)] transition-colors flex-shrink-0"
        >
          <span>Ver todas</span>
          <ArrowRight size={13} aria-hidden="true" />
        </button>
      </div>

      {loading ? (
        <SectionState status="loading" title="Cargando agenda" description="" skeletonHeight="h-52" />
      ) : list.length === 0 ? (
        <div className="flex-1 flex flex-col justify-center">
          <SectionState
            status="empty"
            title="Sin llegadas programadas hoy"
            description="Cuando ingresen reservas desde recepción, web o app móvil verás horario, mesa asignada y avisos VIP aquí."
            icon={<CalendarCheck size={22} />}
            actionLabel="Registrar reserva"
            onAction={() => onNavigate("/reservations")}
          />
        </div>
      ) : (
        <ul className="divide-y divide-[var(--dash-border)] max-h-[296px] overflow-y-auto dash-scrollbar pr-1">
          {list.map((res, idx) => {
            const st = STATUS_STYLE[res.status] ?? STATUS_STYLE.pending;
            return (
              <li key={res.id ?? `${res.name}-${idx}`} className="py-3 first:pt-1 last:pb-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-sm font-bold text-[var(--dash-accent-text)] dash-tabular flex-shrink-0">
                      {formatTime(res.startTime)}
                    </span>
                    <span className="text-sm font-semibold text-[var(--dash-text)] truncate">
                      {res.name || "Huésped / Cliente"}
                    </span>
                    {res.isVIP && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)] flex-shrink-0">
                        <Crown size={11} aria-hidden="true" />
                        VIP
                      </span>
                    )}
                  </div>

                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border flex-shrink-0 ${st.cls}`}>
                    {st.label}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--dash-text-muted)] dash-tabular">
                  <span>{pluralize(res.partySize ?? 1, "persona", "personas")}</span>
                  <span>·</span>
                  <span>{res.tableNumber ? `Mesa ${res.tableNumber}` : "Mesa por asignar"}</span>
                  <span>·</span>
                  <span>{SOURCE_LABEL[res.source ?? "web"] ?? "Web"}</span>
                  {(res.dietaryCount ?? 0) > 0 && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)] border border-[var(--dash-warning-border)]">
                      <Utensils size={10} aria-hidden="true" />
                      {pluralize(res.dietaryCount!, "restricción", "restricciones")}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
