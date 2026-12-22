import { Users, RefreshCw, Clock, ArrowRight } from "lucide-react";
import { useActiveStaff } from "../../hooks/useActiveStaff";
import SectionState from "../shared/SectionState";

interface ActiveStaffCardProps {
  canManageStaff?: boolean;
  onNavigate?: (path: string) => void;
}

const SHIFT_LABEL: Record<string, string> = {
  morning: "Mañana",
  afternoon: "Tarde",
  night: "Noche",
  event: "Evento",
};

const ROLE_LABEL: Record<string, string> = {
  admin: "Admin",
  manager: "Encargado",
  bartender: "Bartender",
  waiter: "Mozo",
  kitchen: "Cocina",
  cashier: "Caja",
};

function getInitials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

function formatElapsed(checkInTime: string): string {
  const ms = Date.now() - new Date(checkInTime).getTime();
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export default function ActiveStaffCard({ canManageStaff, onNavigate }: ActiveStaffCardProps) {
  const { stats, activeEmployees, loading, error, lastRefresh, reload } = useActiveStaff(true);

  return (
    <section className="dash-panel p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-[var(--dash-text)]">Equipo en turno</h3>
          <p className="text-xs text-[var(--dash-text-muted)] mt-0.5 dash-tabular">
            {loading
              ? "Consultando asistencia"
              : error
                ? "No se pudo consultar asistencia"
                : `${activeEmployees.length} en servicio${lastRefresh ? ` · ${lastRefresh}` : ""}`}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={reload}
            disabled={loading}
            aria-label="Actualizar asistencia del personal"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-md text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-surface-hover)] disabled:opacity-50 transition-colors"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} aria-hidden="true" />
          </button>
          {canManageStaff && onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate("/employees/shifts")}
              aria-label="Ver turnos y asistencia"
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-md text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-surface-hover)] transition-colors"
            >
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-4 gap-2 border-y border-[var(--dash-border)] py-3 text-center">
          {[
            { label: "Presentes", value: stats.present, cls: "text-[var(--dash-success-text)]" },
            { label: "En turno", value: stats.onShift, cls: "text-[var(--dash-info-text)]" },
            { label: "Tarde", value: stats.late, cls: "text-[var(--dash-warning-text)]" },
            { label: "Ausentes", value: stats.absent, cls: "text-[var(--dash-danger-text)]" },
          ].map((s) => (
            <div key={s.label}>
              <p className={`text-lg font-bold dash-tabular ${s.cls}`}>{s.value}</p>
              <p className="text-[11px] text-[var(--dash-text-muted)]">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {loading ? (
        <SectionState status="loading" title="Cargando personal" description="" skeletonHeight="h-24" />
      ) : error ? (
        <SectionState
          status="error"
          title="No se pudo cargar la asistencia"
          description="El servicio de turnos no respondió. Intentá actualizar."
          icon={<Users size={20} />}
          actionLabel="Reintentar"
          onAction={reload}
        />
      ) : activeEmployees.length === 0 ? (
        <SectionState
          status="empty"
          title="Sin personal fichado ahora"
          description="Los empleados aparecerán aquí al registrar su entrada de turno."
          icon={<Users size={20} />}
          actionLabel={canManageStaff && onNavigate ? "Ir a turnos" : undefined}
          onAction={canManageStaff && onNavigate ? () => onNavigate("/employees/shifts") : undefined}
        />
      ) : (
        <ul className="divide-y divide-[var(--dash-border)] max-h-[240px] overflow-y-auto dash-scrollbar pr-1">
          {activeEmployees.map((record) => {
            const shiftKey = record.shift?.toLowerCase() ?? "";
            const roleKey = record.user?.role ?? "";
            const elapsed = record.checkIn?.time ? formatElapsed(record.checkIn.time) : "--";

            return (
              <li key={record._id} className="flex items-center gap-3 py-2.5">
                <div className="w-8 h-8 rounded-lg bg-[var(--dash-accent-tint)] border border-[var(--dash-accent-border)] flex items-center justify-center flex-shrink-0">
                  <span className="text-xs font-bold text-[var(--dash-accent)]">
                    {getInitials(record.user?.name ?? "?")}
                  </span>
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[var(--dash-text)] truncate">
                    {record.user?.name ?? "Sin nombre"}
                  </p>
                  <p className="text-xs text-[var(--dash-text-muted)] truncate">
                    {ROLE_LABEL[roleKey] ?? roleKey} · {SHIFT_LABEL[shiftKey] ?? shiftKey}
                  </p>
                </div>

                <div className="flex items-center gap-1 text-xs text-[var(--dash-text-secondary)] flex-shrink-0 dash-tabular">
                  <Clock size={12} aria-hidden="true" />
                  <span>{elapsed}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
