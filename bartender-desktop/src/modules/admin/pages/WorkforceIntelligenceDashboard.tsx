import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Clock,
  DollarSign,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import StaffSubNav from "../components/staff/StaffSubNav";
import { getEmployees } from "../services/userService";
import {
  getTodayAttendance,
  type TodayAttendanceStats,
} from "../services/attendanceService";
import {
  getActivityLogs,
  getShiftSchedules,
  type ActivityLog,
} from "../services/trackingService";
import type { User as UserType } from "../types/user";
import type { ShiftSchedule } from "../types/tracking";
import {
  ROLE_META,
  SHIFT_LABELS,
  computeStaffStats,
  formatHours,
  formatStaffMoney,
} from "../utils/staffHelpers";

export default function WorkforceIntelligenceDashboard() {
  const [employees, setEmployees] = useState<UserType[]>([]);
  const [todayAttendance, setTodayAttendance] = useState<TodayAttendanceStats | null>(null);
  const [schedules, setSchedules] = useState<ShiftSchedule[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [empRes, attRes, schRes, actRes] = await Promise.allSettled([
        getEmployees(),
        getTodayAttendance(),
        getShiftSchedules(),
        getActivityLogs({ limit: 40 }),
      ]);
      if (empRes.status === "fulfilled") {
        setEmployees(Array.isArray(empRes.value) ? empRes.value : []);
      }
      if (attRes.status === "fulfilled") {
        setTodayAttendance(attRes.value || null);
      }
      if (schRes.status === "fulfilled") {
        setSchedules(Array.isArray(schRes.value) ? schRes.value : []);
      }
      if (actRes.status === "fulfilled") {
        setActivities(Array.isArray(actRes.value) ? actRes.value : []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const stats = useMemo(
    () => computeStaffStats(employees, todayAttendance),
    [employees, todayAttendance]
  );

  const filteredActivities = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activities;
    return activities.filter(
      (a) =>
        (a.userName || "").toLowerCase().includes(q) ||
        (a.description || "").toLowerCase().includes(q) ||
        (a.activityType || "").toLowerCase().includes(q)
    );
  }, [activities, search]);

  return (
    <div className="p-4 lg:p-6 max-w-[1600px] mx-auto space-y-4">
      <StaffSubNav />

      {/* Header */}
      <div className="dash-panel p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-[var(--dash-text)]">
            Analítica y auditoría laboral
          </h1>
          <p className="text-xs text-[var(--dash-text-muted)] mt-0.5">
            Datos reales sincronizados con asistencia, turnos y registro de actividad.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] self-start sm:self-auto"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Actualizar
        </button>
      </div>

      {/* KPIs 100% reales (sin 185h, $840.000 ni 97.4% inventados) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="dash-panel p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[var(--dash-text-muted)]">Horas reales del mes</p>
            <p className="mt-1 text-2xl font-bold text-[var(--dash-gold-text)] dash-tabular">
              {formatHours(stats.monthHours)}
            </p>
            <p className="text-[11px] text-[var(--dash-text-muted)] mt-0.5">
              {stats.monthHours > 0
                ? `Acumuladas por ${stats.total} colaboradores`
                : "Sin fichajes registrados este mes"}
            </p>
          </div>
          <span className="h-10 w-10 rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] flex items-center justify-center shrink-0">
            <Clock size={18} />
          </span>
        </div>

        <div className="dash-panel p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-[var(--dash-text-muted)]">Costo laboral real</p>
            <p className="mt-1 text-2xl font-bold text-[var(--dash-text)] dash-tabular truncate">
              {stats.hasRealRates
                ? formatStaffMoney(stats.estimatedRealCost)
                : "Sin tarifas"}
            </p>
            <p className="text-[11px] text-[var(--dash-text-muted)] mt-0.5">
              {stats.hasRealRates
                ? "Horas reales x tarifa horaria"
                : "Carga tarifas por hora en Ficha 360"}
            </p>
          </div>
          <span className="h-10 w-10 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] flex items-center justify-center shrink-0">
            <DollarSign size={18} />
          </span>
        </div>

        <div className="dash-panel p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[var(--dash-text-muted)]">En servicio ahora</p>
            <p className="mt-1 text-2xl font-bold text-[var(--dash-success-text)] dash-tabular">
              {stats.onShift} / {stats.active}
            </p>
            <p className="text-[11px] text-[var(--dash-text-muted)] mt-0.5">
              Presencia física con check-in abierto
            </p>
          </div>
          <span className="h-10 w-10 rounded-xl border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)] flex items-center justify-center shrink-0">
            <Users size={18} />
          </span>
        </div>

        <div className="dash-panel p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[var(--dash-text-muted)]">Eventos auditados</p>
            <p className="mt-1 text-2xl font-bold text-[var(--dash-accent-text)] dash-tabular">
              {activities.length}
            </p>
            <p className="text-[11px] text-[var(--dash-text-muted)] mt-0.5">
              Últimos registros de actividad
            </p>
          </div>
          <span className="h-10 w-10 rounded-xl border border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)] flex items-center justify-center shrink-0">
            <Activity size={18} />
          </span>
        </div>
      </div>

      {/* Distribución por rol + Cobertura de turnos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="dash-panel p-4 space-y-3">
          <h2 className="text-sm font-semibold text-[var(--dash-text)]">
            Distribución real por rol
          </h2>
          {stats.total === 0 ? (
            <p className="text-xs text-[var(--dash-text-muted)] py-6 text-center">
              Sin colaboradores registrados.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {Object.entries(stats.byRole).map(([role, count]) => {
                const pct = Math.round((count / stats.total) * 100);
                return (
                  <div
                    key={role}
                    className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3"
                  >
                    <p className="text-xs font-medium text-[var(--dash-text)]">
                      {ROLE_META[role]?.label || role}
                    </p>
                    <p className="text-xl font-bold text-[var(--dash-gold-text)] dash-tabular mt-0.5">
                      {count}
                    </p>
                    <p className="text-[10px] text-[var(--dash-text-muted)] dash-tabular">
                      {pct}% de la dotación
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="dash-panel p-4 space-y-3">
          <h2 className="text-sm font-semibold text-[var(--dash-text)]">
            Plantillas de turno configuradas ({schedules.length})
          </h2>
          {schedules.length === 0 ? (
            <p className="text-xs text-[var(--dash-text-muted)] py-6 text-center">
              No hay plantillas creadas en el Planificador de turnos.
            </p>
          ) : (
            <div className="space-y-2">
              {schedules.map((s) => {
                const assigned = Array.isArray(s.assignedEmployees)
                  ? s.assignedEmployees.length
                  : 0;
                const pct =
                  s.maxEmployees > 0
                    ? Math.min(100, Math.round((assigned / s.maxEmployees) * 100))
                    : 0;
                return (
                  <div
                    key={s._id}
                    className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--dash-text)]">
                        {SHIFT_LABELS[s.shiftType]?.label || s.shiftType} ({s.startTime} - {s.endTime})
                      </span>
                      <span className="text-[var(--dash-text-muted)] dash-tabular">
                        {assigned} / {s.maxEmployees} (mín {s.minEmployees})
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--dash-surface)] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${assigned >= s.minEmployees
                            ? "bg-[var(--dash-success)]"
                            : "bg-[var(--dash-gold)]"
                          }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Feed de auditoría real */}
      <section className="dash-panel p-4 space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[var(--dash-text)]">
              Registro de actividad y auditoría
            </h2>
            <p className="text-xs text-[var(--dash-text-muted)]">
              Operaciones reales registradas por el servidor
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search
              size={13}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)]"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar en auditoría..."
              className="w-full h-8 pl-8 pr-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] focus:outline-none focus:border-[var(--dash-gold-border)]"
            />
          </div>
        </div>

        {filteredActivities.length === 0 ? (
          <p className="text-xs text-[var(--dash-text-muted)] py-8 text-center">
            No hay registros de actividad que coincidan.
          </p>
        ) : (
          <div className="divide-y divide-[var(--dash-border)] max-h-80 overflow-y-auto">
            {filteredActivities.map((act, idx) => (
              <div
                key={act._id || idx}
                className="py-2.5 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[var(--dash-text)] truncate">
                      {act.userName || "Sistema"}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-md text-[10px] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]">
                      {act.userRole || act.activityType}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--dash-text-secondary)] truncate mt-0.5">
                    {act.description}
                  </p>
                </div>
                <span className="text-[11px] text-[var(--dash-text-muted)] dash-tabular shrink-0">
                  {act.timestamp
                    ? new Date(act.timestamp).toLocaleDateString("es-AR", {
                      day: "2-digit",
                      month: "short",
                    })
                    : ""}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
