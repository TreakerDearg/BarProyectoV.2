import {
  Clock,
  LogIn,
  LogOut,
  MapPin,
  Settings2,
} from "lucide-react";
import type { User as UserType } from "../types/user";
import type { ShiftSchedule, SpecialEvent } from "../types/tracking";
import {
  ROLE_META,
  SHIFT_LABELS,
  formatHours,
  getElapsedTimeLabel,
  getInitials,
} from "../utils/staffHelpers";
import WeeklyHeatmapStrip from "./staff/WeeklyHeatmapStrip";

interface EmployeeCardProps {
  user: UserType;
  shiftSchedules?: ShiftSchedule[];
  specialEvents?: SpecialEvent[];
  onInspect: (user: UserType) => void;
  onToggleStatus: (user: UserType) => void;
  onQuickCheckIn?: (user: UserType) => void;
  onQuickCheckOut?: (user: UserType) => void;
}

export default function EmployeeCard({
  user,
  shiftSchedules = [],
  specialEvents = [],
  onInspect,
  onToggleStatus,
  onQuickCheckIn,
  onQuickCheckOut,
}: EmployeeCardProps) {
  const roleMeta = ROLE_META[user.role] || {
    label: user.role || "Personal",
    badgeCls:
      "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]",
    stationFallback: "Sin asignar",
  };

  const shiftMeta = user.shift ? SHIFT_LABELS[user.shift] : null;
  const status = user.attendance?.currentStatus || "checked-out";
  const isCheckedIn = status === "checked-in" && user.isActive !== false;
  const isBreak = status === "break" && user.isActive !== false;
  const elapsed = isCheckedIn
    ? getElapsedTimeLabel(user.attendance?.lastCheckIn)
    : null;
  const monthHours = Number(user.attendance?.thisMonth?.totalHours ?? 0);
  const station = user.station || roleMeta.stationFallback;
  const isActive = user.isActive !== false;

  return (
    <article
      className={`dash-panel p-4 flex flex-col gap-3.5 justify-between transition-colors ${!isActive ? "opacity-65" : "hover:border-[var(--dash-gold-border)]"
        }`}
    >
      {/* Cabecera: avatar + identidad + estado real */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          {user.avatar ? (
            <img
              src={user.avatar}
              alt={user.name}
              className="h-11 w-11 rounded-xl object-cover border border-[var(--dash-border)] shrink-0"
            />
          ) : (
            <div className="h-11 w-11 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] flex items-center justify-center text-sm font-bold text-[var(--dash-gold-text)] shrink-0">
              {getInitials(user.name)}
            </div>
          )}

          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[var(--dash-text)] truncate">
              {user.name}
            </h3>
            <div className="flex items-center gap-1.5 flex-wrap mt-1">
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${roleMeta.badgeCls}`}
              >
                {roleMeta.label}
              </span>
              {!isActive && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-medium border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]">
                  Inactivo
                </span>
              )}
            </div>
          </div>
        </div>

        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${isCheckedIn
            ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
            : isBreak
              ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
              : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
            }`}
        >
          {isCheckedIn ? "En turno" : isBreak ? "Descanso" : "Fuera"}
        </span>
      </div>

      {/* Estación y turno */}
      <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-3 py-2 space-y-1 text-[11px]">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[var(--dash-text-muted)] truncate">
            <MapPin size={11} className="shrink-0" />
            {station}
          </span>
          {elapsed && (
            <span className="font-semibold text-[var(--dash-success-text)] dash-tabular shrink-0">
              {elapsed}
            </span>
          )}
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[var(--dash-text-secondary)]">
            <Clock size={11} className="shrink-0" />
            {shiftMeta ? shiftMeta.label : "Sin turno asignado"}
          </span>
          <span className="text-[var(--dash-text-muted)] dash-tabular">
            {shiftMeta ? shiftMeta.hours : ""}
          </span>
        </div>
      </div>

      {/* Heatmap semanal Lu-Do */}
      <WeeklyHeatmapStrip
        user={user}
        shiftSchedules={shiftSchedules}
        specialEvents={specialEvents}
      />

      {/* Métricas reales (sin 4.8 falso) */}
      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--dash-border)] text-xs">
        <div>
          <p className="text-[10px] text-[var(--dash-text-muted)]">Horas mes</p>
          <p className="font-bold text-[var(--dash-text)] dash-tabular">
            {formatHours(monthHours)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] text-[var(--dash-text-muted)]">Asistencias mes</p>
          <p className="font-bold text-[var(--dash-text)] dash-tabular">
            {Number(user.attendance?.thisMonth?.present ?? 0)}
          </p>
        </div>
      </div>

      {/* Acciones */}
      <div className="pt-2 border-t border-[var(--dash-border)] flex items-center gap-1.5">
        {isActive && isCheckedIn && onQuickCheckOut ? (
          <button
            type="button"
            onClick={() => onQuickCheckOut(user)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-xl text-xs font-semibold border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)] hover:opacity-90"
          >
            <LogOut size={12} />
            Fichar salida
          </button>
        ) : isActive && onQuickCheckIn ? (
          <button
            type="button"
            onClick={() => onQuickCheckIn(user)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-xl text-xs font-semibold border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)] hover:opacity-90"
          >
            <LogIn size={12} />
            Fichar entrada
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onToggleStatus(user)}
            className="flex-1 h-8 px-3 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]"
          >
            {isActive ? "Desactivar" : "Reactivar"}
          </button>
        )}

        <button
          type="button"
          onClick={() => onInspect(user)}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl text-xs font-medium border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] hover:opacity-90"
        >
          <Settings2 size={12} />
          Ficha 360
        </button>
      </div>
    </article>
  );
}
