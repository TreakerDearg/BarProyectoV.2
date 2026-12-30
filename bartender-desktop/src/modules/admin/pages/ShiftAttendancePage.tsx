import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  CalendarClock,
  CalendarHeart,
  Clock,
  LogIn,
  LogOut,
  RefreshCw,
  Users,
  X,
} from "lucide-react";
import StaffSubNav from "../components/staff/StaffSubNav";
import ShiftPlannerSection from "../components/staff/ShiftPlannerSection";
import { getEmployees } from "../services/userService";
import {
  getTodayAttendance,
  recordCheckIn,
  recordCheckOut,
  type TodayAttendanceStats,
} from "../services/attendanceService";
import { getShiftSchedules, getSpecialEvents } from "../services/trackingService";
import type { User as UserType } from "../types/user";
import type { ShiftSchedule, SpecialEvent } from "../types/tracking";
import {
  EVENT_CATEGORY_META,
  ROLE_META,
  SHIFT_COLOR_META,
  SHIFT_LABELS,
  computeStaffStats,
  formatHours,
  getElapsedTimeLabel,
  getEventStyle,
  getEventsForDate,
  toLocalISODate,
} from "../utils/staffHelpers";
import { extractApiErrorMessage } from "../../../utils/apiError";

type ShiftTab = "live" | "planner";

export default function ShiftAttendancePage() {
  const [tab, setTab] = useState<ShiftTab>("live");
  const [employees, setEmployees] = useState<UserType[]>([]);
  const [todayAttendance, setTodayAttendance] = useState<TodayAttendanceStats | null>(null);
  const [schedules, setSchedules] = useState<ShiftSchedule[]>([]);
  const [specialEvents, setSpecialEvents] = useState<SpecialEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [empRes, attRes, schRes, evRes] = await Promise.allSettled([
        getEmployees(),
        getTodayAttendance(),
        getShiftSchedules(),
        getSpecialEvents({ isActive: true }),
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
      if (evRes.status === "fulfilled") {
        setSpecialEvents(Array.isArray(evRes.value) ? evRes.value : []);
      }
      setError(null);
    } catch {
      setError("No se pudieron cargar los datos de turnos y asistencia.");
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

  const activeEmployees = useMemo(
    () =>
      employees.filter(
        (e) => e.isActive !== false && e.attendance?.currentStatus === "checked-in"
      ),
    [employees]
  );

  const offDutyEmployees = useMemo(
    () =>
      employees.filter(
        (e) => e.isActive !== false && e.attendance?.currentStatus !== "checked-in"
      ),
    [employees]
  );

  const coverageByStation = useMemo(() => {
    const groups = [
      { id: "bartender", label: "Barra" },
      { id: "waiter", label: "Salón" },
      { id: "kitchen", label: "Cocina" },
      { id: "cashier", label: "Caja" },
    ];
    return groups.map((g) => {
      const total = employees.filter((e) => e.isActive !== false && e.role === g.id).length;
      const present = activeEmployees.filter((e) => e.role === g.id).length;
      return { ...g, total, present };
    });
  }, [employees, activeEmployees]);

  const handleCheckIn = async (emp: UserType) => {
    setBusyId(emp._id);
    setError(null);
    try {
      await recordCheckIn({
        targetUserId: emp._id,
        shift: emp.shift || "night",
        station: emp.station,
      });
      await loadData();
    } catch (err) {
      setError(extractApiErrorMessage(err, "No se pudo fichar entrada."));
    } finally {
      setBusyId(null);
    }
  };

  const handleCheckOut = async (emp: UserType) => {
    setBusyId(emp._id);
    setError(null);
    setNotice(null);
    try {
      const res = await recordCheckOut({ targetUserId: emp._id });
      if (res?.reconciled) {
        setNotice(`Se reconcilió el estado de ${emp.name} (no tenía un ingreso abierto).`);
      }
      await loadData();
    } catch (err) {
      setError(extractApiErrorMessage(err, "No se pudo fichar salida."));
    } finally {
      setBusyId(null);
    }
  };

  const todayEvents = useMemo(
    () => getEventsForDate(specialEvents, toLocalISODate()),
    [specialEvents]
  );

  const activeCoveragePct =
    stats.active > 0 ? Math.round((stats.onShift / stats.active) * 100) : 0;

  return (
    <div className="w-full space-y-4 pb-6">
      <StaffSubNav />

      {/* Header con toggle Monitor en vivo | Planificador */}
      <div className="dash-panel p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-[var(--dash-text)]">
            Turnos y asistencia
          </h1>
          <p className="text-xs text-[var(--dash-text-muted)] dash-tabular mt-0.5">
            {stats.onShift} en servicio ahora · {schedules.length} plantilla{schedules.length === 1 ? "" : "s"} de turno
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            className="inline-flex items-center rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "live"}
              onClick={() => setTab("live")}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium ${tab === "live"
                ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                : "text-[var(--dash-text-muted)] border border-transparent"
                }`}
            >
              <Activity size={13} />
              Monitor en vivo
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "planner"}
              onClick={() => setTab("planner")}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium ${tab === "planner"
                ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                : "text-[var(--dash-text-muted)] border border-transparent"
                }`}
            >
              <CalendarClock size={13} />
              Planificador
            </button>
          </div>

          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            aria-label="Actualizar"
            className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* KPIs reales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {[
          {
            label: "En servicio ahora",
            value: String(stats.onShift),
            detail: `de ${stats.active} activos`,
            icon: Users,
            tone:
              stats.onShift > 0
                ? "text-[var(--dash-success-text)]"
                : "text-[var(--dash-text-muted)]",
          },
          {
            label: "Cobertura actual",
            value: `${activeCoveragePct}%`,
            detail: "Dotación presente vs activa",
            icon: Activity,
            tone: "text-[var(--dash-gold-text)]",
          },
          {
            label: "Horas computadas hoy",
            value: formatHours(stats.todayHours),
            detail: "Sincronizado con asistencia",
            icon: Clock,
            tone: "text-[var(--dash-accent-text)]",
          },
          {
            label: "Plantillas activas",
            value: String(schedules.length),
            detail: "Configuradas para agenda",
            icon: CalendarClock,
            tone: "text-[var(--dash-text)]",
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="dash-panel p-4 flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-xs font-medium text-[var(--dash-text-muted)]">
                  {kpi.label}
                </p>
                <p className={`mt-1 text-2xl font-bold dash-tabular ${kpi.tone}`}>
                  {kpi.value}
                </p>
                <p className="text-[11px] text-[var(--dash-text-muted)] mt-0.5">
                  {kpi.detail}
                </p>
              </div>
              <span className="h-10 w-10 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] flex items-center justify-center shrink-0">
                <Icon size={18} />
              </span>
            </div>
          );
        })}
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-xs text-[var(--dash-gold-text)]"
        >
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Cerrar">
            <X size={13} />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-xs text-[var(--dash-danger-text)]"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle size={14} />
            {error}
          </span>
          <button type="button" onClick={() => setError(null)} aria-label="Cerrar">
            <X size={13} />
          </button>
        </div>
      )}

      {todayEvents.length > 0 && tab === "live" && (
        <div className="space-y-2">
          {todayEvents.map((ev) => {
            const evStyle = getEventStyle(ev);
            const catMeta = EVENT_CATEGORY_META[ev.category] || EVENT_CATEGORY_META.general;
            return (
              <div
                key={ev._id}
                style={evStyle.style}
                className={`flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl text-xs ${evStyle.className}`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <CalendarHeart size={15} className="shrink-0" />
                  <span className="font-semibold truncate">Hoy: {ev.title}</span>
                  <span className="opacity-85">({catMeta.label})</span>
                </div>
                <span className="dash-tabular font-medium shrink-0">
                  {ev.startTime} - {ev.endTime} · {ev.mode === "replace" ? "Reemplaza turnos" : "Suma a turnos"}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {tab === "live" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Izquierda: En servicio + Fichaje rápido */}
          <div className="lg:col-span-8 space-y-4">
            <section className="dash-panel p-4 space-y-3">
              <h2 className="text-sm font-semibold text-[var(--dash-text)]">
                Personal en servicio activo ({activeEmployees.length})
              </h2>
              {activeEmployees.length === 0 ? (
                <div className="py-10 text-center space-y-1.5 rounded-xl border border-dashed border-[var(--dash-border)]">
                  <Clock size={20} className="mx-auto text-[var(--dash-text-muted)]" />
                  <p className="text-xs font-medium text-[var(--dash-text)]">
                    No hay colaboradores con fichaje abierto
                  </p>
                  <p className="text-[11px] text-[var(--dash-text-muted)]">
                    Usa el fichaje rápido de abajo para registrar entradas.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeEmployees.map((emp) => {
                    const elapsed = getElapsedTimeLabel(emp.attendance?.lastCheckIn);
                    const shiftKey = emp.shift || "night";
                    const shiftInfo = SHIFT_LABELS[shiftKey];
                    const shiftColor = SHIFT_COLOR_META[shiftKey];
                    return (
                      <div
                        key={emp._id}
                        className="rounded-xl border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="text-xs font-semibold text-[var(--dash-text)] truncate">
                                {emp.name}
                              </p>
                              <span
                                className={`px-1.5 py-0.5 rounded-md border text-[10px] font-medium ${shiftColor.badgeCls}`}
                              >
                                {shiftColor.label}
                              </span>
                            </div>
                            <p className="text-[11px] text-[var(--dash-text-secondary)] mt-0.5">
                              {ROLE_META[emp.role]?.label || emp.role} ·{" "}
                              {shiftInfo?.label || "Turno libre"}
                            </p>
                          </div>
                          <span className="text-xs font-bold text-[var(--dash-success-text)] dash-tabular shrink-0">
                            {elapsed || "Activo"}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={busyId === emp._id}
                          onClick={() => handleCheckOut(emp)}
                          className="w-full h-8 rounded-lg text-xs font-semibold border border-[var(--dash-danger-border)] bg-[var(--dash-surface)] text-[var(--dash-danger-text)] inline-flex items-center justify-center gap-1.5"
                        >
                          <LogOut size={12} />
                          {busyId === emp._id ? "..." : "Fichar salida"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="dash-panel p-4 space-y-3">
              <h2 className="text-sm font-semibold text-[var(--dash-text)]">
                Fuera de servicio: fichaje rápido ({offDutyEmployees.length})
              </h2>
              {offDutyEmployees.length === 0 ? (
                <p className="text-xs text-[var(--dash-text-muted)] py-4">
                  Todo el personal activo ya tiene fichaje abierto.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {offDutyEmployees.map((emp) => (
                    <div
                      key={emp._id}
                      className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--dash-text)] truncate">
                          {emp.name}
                        </p>
                        <p className="text-[11px] text-[var(--dash-text-muted)] truncate">
                          {ROLE_META[emp.role]?.label || emp.role} ·{" "}
                          {emp.station || ROLE_META[emp.role]?.stationFallback || "General"}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={busyId === emp._id}
                        onClick={() => handleCheckIn(emp)}
                        className="h-8 px-3 rounded-lg text-[11px] font-semibold border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)] inline-flex items-center gap-1 shrink-0"
                      >
                        <LogIn size={12} />
                        {busyId === emp._id ? "..." : "Entrada"}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Derecha: Salud de cobertura */}
          <aside className="lg:col-span-4 space-y-4">
            <section className="dash-panel p-4 space-y-3">
              <h2 className="text-sm font-semibold text-[var(--dash-text)]">
                Salud de cobertura
              </h2>
              <div className="space-y-2.5">
                {coverageByStation.map((st) => {
                  const pct =
                    st.total > 0 ? Math.round((st.present / st.total) * 100) : 0;
                  return (
                    <div key={st.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[var(--dash-text)]">
                          {st.label}
                        </span>
                        <span className="text-[var(--dash-text-muted)] dash-tabular">
                          {st.present} / {st.total}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[var(--dash-surface-subtle)] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${pct >= 80
                            ? "bg-[var(--dash-success)]"
                            : pct > 0
                              ? "bg-[var(--dash-gold)]"
                              : "bg-[var(--dash-border)]"
                            }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </aside>
        </div>
      ) : (
        <ShiftPlannerSection
          employees={employees}
          schedules={schedules}
          specialEvents={specialEvents}
          onRefresh={loadData}
        />
      )}
    </div>
  );
}
