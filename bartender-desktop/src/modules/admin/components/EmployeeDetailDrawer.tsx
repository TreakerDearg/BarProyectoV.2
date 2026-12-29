import { useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  History,
  KeyRound,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  RotateCcw,
  Save,
  ShieldCheck,
  X,
} from "lucide-react";
import type {
  Role,
  Shift,
  User as UserType,
  UserSchedule,
} from "../types/user";
import type { ShiftSchedule } from "../types/tracking";
import {
  getUserAttendance,
  type AttendanceRecord,
} from "../services/attendanceService";
import { changePassword } from "../services/userService";
import {
  ALL_PERMISSION_KEYS,
  DEFAULT_ROLE_PERMISSIONS,
  PERMISSION_GROUPS,
  type SystemRole,
} from "../constants/permissionDefinitions";
import {
  DAYS_OF_WEEK,
  ROLE_META,
  SHIFT_COLOR_META,
  SHIFT_LABELS,
  buildSchedulePreset,
  calcDayDurationHours,
  formatHours,
  getElapsedTimeLabel,
  getInitials,
  inferDayShiftType,
  resolveEmployeeWeeklySchedule,
  type SchedulePresetId,
} from "../utils/staffHelpers";

interface EmployeeDetailDrawerProps {
  user: UserType | null;
  isOpen: boolean;
  shiftSchedules?: ShiftSchedule[];
  onClose: () => void;
  onSave: (userId: string, updates: Partial<UserType>) => Promise<void>;
  onQuickCheckIn?: (user: UserType) => Promise<void>;
  onQuickCheckOut?: (user: UserType) => Promise<void>;
}

const STATIONS_BY_ROLE: Record<string, string[]> = {
  bartender: ["Barra principal", "Barra cócteles y VIP", "Barra terraza"],
  waiter: ["Salón principal", "Terraza exterior", "Sector VIP"],
  kitchen: ["Cocina y fuegos", "Partida fría y tapas", "Pase"],
  cashier: ["Caja central", "Caja barra"],
  admin: ["Administración y control", "Supervisión general"],
};

const ROLE_OPTIONS: { value: SystemRole; label: string }[] = [
  { value: "admin", label: "Administrador" },
  { value: "bartender", label: "Bartender" },
  { value: "waiter", label: "Mozo / Salón" },
  { value: "kitchen", label: "Cocina" },
  { value: "cashier", label: "Caja" },
];

const SCHEDULE_PRESETS: { id: SchedulePresetId; label: string }[] = [
  { id: "shift", label: "Cargar de turno" },
  { id: "mon_fri", label: "Lun a Vie" },
  { id: "thu_sun", label: "Jue a Dom" },
  { id: "all_off", label: "Todos franco" },
];

function SwitchControl({
  checked,
  onChange,
  label,
  tone = "gold",
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  tone?: "gold" | "success";
}) {
  const activeCls =
    tone === "success"
      ? "border-[var(--dash-success-border)] bg-[var(--dash-success)]"
      : "border-[var(--dash-gold-border)] bg-[var(--dash-gold)]";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
        checked ? activeCls : "border-[var(--dash-border)] bg-[var(--dash-surface)]"
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-[18px]" : "translate-x-[2px]"
        }`}
      />
    </button>
  );
}

function DrawerContent({
  user,
  shiftSchedules,
  onClose,
  onSave,
  onQuickCheckIn,
  onQuickCheckOut,
}: {
  user: UserType;
  shiftSchedules: ShiftSchedule[];
  onClose: () => void;
  onSave: (userId: string, updates: Partial<UserType>) => Promise<void>;
  onQuickCheckIn?: (user: UserType) => Promise<void>;
  onQuickCheckOut?: (user: UserType) => Promise<void>;
}) {
  const resolvedInitial = resolveEmployeeWeeklySchedule(user, shiftSchedules);
  const initialStation =
    user.station || ROLE_META[user.role]?.stationFallback || "Salón principal";

  const [tab, setTab] = useState<"profile" | "schedule" | "permissions" | "history">("profile");
  const [name, setName] = useState(user.name || "");
  const [email, setEmail] = useState(user.email || "");
  const [phone, setPhone] = useState(user.phone || "");
  const [role, setRole] = useState<Role>(user.role || "waiter");
  const [shift, setShift] = useState<Shift>(user.shift || "night");
  const [station, setStation] = useState(initialStation);
  const [hourlyRate, setHourlyRate] = useState<string>(
    user.hourlyRate ? String(user.hourlyRate) : ""
  );
  const [isActive, setIsActive] = useState(user.isActive !== false);
  const [notes, setNotes] = useState(user.notes || "");
  const [schedule, setSchedule] = useState<UserSchedule>(() =>
    resolvedInitial.source === "custom" ? resolvedInitial.schedule : user.schedule || {}
  );
  const [scheduleDirty, setScheduleDirty] = useState(false);
  const [permissions, setPermissions] = useState<Record<string, boolean>>(
    (user.permissions as Record<string, boolean>) || {}
  );

  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [pwSaving, setPwSaving] = useState(false);
  const [checkBusy, setCheckBusy] = useState(false);

  const [history, setHistory] = useState<AttendanceRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (tab !== "history") return;
    let cancelled = false;
    setHistoryLoading(true);
    void (async () => {
      try {
        const list = await getUserAttendance(user._id);
        if (!cancelled) setHistory(Array.isArray(list) ? list : []);
      } catch {
        if (!cancelled) setHistory([]);
      } finally {
        if (!cancelled) setHistoryLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tab, user._id]);

  const weeklyHours = DAYS_OF_WEEK.reduce(
    (sum, d) => sum + calcDayDurationHours(schedule[d.key]),
    0
  );
  const activeDaysCount = DAYS_OF_WEEK.filter((d) =>
    Boolean(schedule[d.key]?.isAvailable)
  ).length;
  const activePermissionsCount = ALL_PERMISSION_KEYS.filter((k) =>
    Boolean(permissions[k])
  ).length;

  const isCheckedIn =
    user.attendance?.currentStatus === "checked-in" && user.isActive !== false;
  const elapsed = isCheckedIn
    ? getElapsedTimeLabel(user.attendance?.lastCheckIn)
    : null;
  const monthHours = Number(user.attendance?.thisMonth?.totalHours ?? 0);
  const monthPresent = Number(user.attendance?.thisMonth?.present ?? 0);
  const historyTotalHours = history.reduce(
    (sum, rec) => sum + Number(rec.workedHours ?? 0),
    0
  );

  const roleMeta = ROLE_META[role] || ROLE_META.waiter;
  const stationOptions = STATIONS_BY_ROLE[role] || ["Salón principal"];
  const stationSelectOptions = stationOptions.includes(station)
    ? stationOptions
    : [station, ...stationOptions];

  const handleRoleChange = (nextRole: SystemRole) => {
    setRole(nextRole);
    const allowed = STATIONS_BY_ROLE[nextRole] || [];
    if (allowed.length > 0 && !allowed.includes(station)) {
      setStation(allowed[0]);
    }
  };

  const applySchedulePreset = (preset: SchedulePresetId) => {
    const next = buildSchedulePreset(preset, shift, shiftSchedules, user._id);
    setSchedule(next);
    setScheduleDirty(true);
    setFeedback(null);
  };

  const applyRolePermissions = () => {
    const sysRole = (role === "client" ? "waiter" : role) as SystemRole;
    const base = DEFAULT_ROLE_PERMISSIONS[sysRole];
    if (base) {
      setPermissions({ ...base });
      setFeedback({
        type: "ok",
        text: `Permisos base de ${ROLE_META[sysRole]?.label || sysRole} aplicados. Guarda la ficha para confirmar.`,
      });
    }
  };

  const handleQuickAttendance = async () => {
    setFeedback(null);
    setCheckBusy(true);
    try {
      if (isCheckedIn && onQuickCheckOut) {
        await onQuickCheckOut(user);
        setFeedback({ type: "ok", text: "Salida registrada." });
      } else if (!isCheckedIn && onQuickCheckIn) {
        await onQuickCheckIn(user);
        setFeedback({ type: "ok", text: "Entrada registrada." });
      }
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "No se pudo actualizar el fichaje.",
      });
    } finally {
      setCheckBusy(false);
    }
  };

  const handleSaveProfile = async () => {
    setFeedback(null);
    if (!name.trim() || !email.trim()) {
      setFeedback({ type: "err", text: "Nombre y email son obligatorios." });
      return;
    }
    setSaving(true);
    try {
      const parsedRate = Number(hourlyRate);
      await onSave(user._id, {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        role,
        shift,
        station,
        hourlyRate:
          hourlyRate !== "" && Number.isFinite(parsedRate) && parsedRate >= 0
            ? parsedRate
            : undefined,
        isActive,
        notes: notes.trim(),
        schedule,
        permissions: permissions as UserType["permissions"],
      });
      setScheduleDirty(false);
      setFeedback({ type: "ok", text: "Ficha 360 guardada correctamente." });
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "No se pudo guardar la ficha.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async () => {
    setPwMsg(null);
    if (newPassword.trim().length < 6) {
      setPwMsg({ type: "err", text: "Mínimo 6 caracteres." });
      return;
    }
    setPwSaving(true);
    try {
      await changePassword(user._id, newPassword.trim());
      setNewPassword("");
      setPwMsg({ type: "ok", text: "Contraseña / PIN actualizado." });
    } catch (err) {
      setPwMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Error al actualizar.",
      });
    } finally {
      setPwSaving(false);
    }
  };

  const inputCls =
    "w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] focus:outline-none focus:border-[var(--dash-gold-border)]";

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Cerrar ficha"
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-[1px]"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Ficha 360 de ${user.name}`}
        className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-[var(--dash-border)] bg-[var(--dash-surface)] shadow-2xl"
      >
        {/* Cabecera 360 enriquecida */}
        <div className="p-4 sm:p-5 border-b border-[var(--dash-border)] space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="h-12 w-12 rounded-2xl object-cover border border-[var(--dash-border)] shrink-0"
                />
              ) : (
                <div className="h-12 w-12 rounded-2xl border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] flex items-center justify-center text-base font-bold shrink-0">
                  {getInitials(user.name)}
                </div>
              )}

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base font-semibold text-[var(--dash-text)] truncate">
                    {user.name}
                  </h2>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${roleMeta.badgeCls}`}
                  >
                    {roleMeta.label}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                      isCheckedIn
                        ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                        : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
                    }`}
                  >
                    {isCheckedIn ? `En turno${elapsed ? ` (${elapsed})` : ""}` : "Fuera de servicio"}
                  </span>
                </div>
                <p className="text-xs text-[var(--dash-text-muted)] mt-1 flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={11} />
                    {station}
                  </span>
                  <span>{user.email}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {user.isActive !== false && (onQuickCheckIn || onQuickCheckOut) && (
                <button
                  type="button"
                  disabled={checkBusy}
                  onClick={handleQuickAttendance}
                  className={`hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-xl text-xs font-semibold border transition-colors disabled:opacity-60 ${
                    isCheckedIn
                      ? "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]"
                      : "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                  }`}
                >
                  {checkBusy ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : isCheckedIn ? (
                    <LogOut size={12} />
                  ) : (
                    <LogIn size={12} />
                  )}
                  {isCheckedIn ? "Salida" : "Entrada"}
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                className="p-2 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Tira resumen de métricas reales */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-3 py-2">
              <p className="text-[10px] text-[var(--dash-text-muted)]">Horas mes</p>
              <p className="text-sm font-bold text-[var(--dash-text)] dash-tabular mt-0.5">
                {formatHours(monthHours)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-3 py-2">
              <p className="text-[10px] text-[var(--dash-text-muted)]">Asistencias mes</p>
              <p className="text-sm font-bold text-[var(--dash-text)] dash-tabular mt-0.5">
                {monthPresent}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-3 py-2">
              <p className="text-[10px] text-[var(--dash-text-muted)]">Carga semanal</p>
              <p className="text-sm font-bold text-[var(--dash-gold-text)] dash-tabular mt-0.5">
                {activeDaysCount > 0 ? `${weeklyHours} h (${activeDaysCount}d)` : "Sin definir"}
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 px-4 sm:px-5 pt-2 border-b border-[var(--dash-border)] overflow-x-auto">
          {(
            [
              { id: "profile", label: "Perfil y puesto" },
              { id: "schedule", label: `Horario (${weeklyHours} h)` },
              { id: "permissions", label: `Permisos (${activePermissionsCount})` },
              { id: "history", label: "Asistencia" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-2.5 text-xs font-medium border-b-2 whitespace-nowrap transition-colors ${
                tab === t.id
                  ? "border-[var(--dash-gold)] text-[var(--dash-gold-text)]"
                  : "border-transparent text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {feedback && (
            <div
              role={feedback.type === "err" ? "alert" : "status"}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-medium ${
                feedback.type === "ok"
                  ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                  : "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]"
              }`}
            >
              {feedback.type === "ok" ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
              <span>{feedback.text}</span>
            </div>
          )}

          {tab === "profile" && (
            <div className="space-y-4">
              {/* Estado de cuenta */}
              <div className="flex items-center justify-between rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-4 py-3">
                <div>
                  <p className="text-xs font-semibold text-[var(--dash-text)]">
                    Acceso al sistema
                  </p>
                  <p className="text-[11px] text-[var(--dash-text-muted)]">
                    {isActive
                      ? "La cuenta puede iniciar sesión y fichar turnos"
                      : "Cuenta suspendida temporalmente"}
                  </p>
                </div>
                <SwitchControl
                  checked={isActive}
                  onChange={setIsActive}
                  label="Estado de la cuenta"
                  tone="success"
                />
              </div>

              {/* Datos básicos */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-medium text-[var(--dash-text-secondary)] block mb-1">
                    Nombre completo *
                  </label>
                  <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[var(--dash-text-secondary)] block mb-1">
                    Email *
                  </label>
                  <input value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[var(--dash-text-secondary)] block mb-1">
                    Teléfono
                  </label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+54 9 11 ..."
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[var(--dash-text-secondary)] block mb-1">
                    Tarifa por hora ($)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={hourlyRate}
                    onChange={(e) => setHourlyRate(e.target.value)}
                    placeholder="Para costo laboral real"
                    className={`${inputCls} dash-tabular`}
                  />
                </div>
              </div>

              {/* Selector visual de rol */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-[var(--dash-text-secondary)]">
                  Rol operativo
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {ROLE_OPTIONS.map((opt) => {
                    const active = role === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handleRoleChange(opt.value)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                          active
                            ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                            : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Estación y turno */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-medium text-[var(--dash-text-secondary)] block mb-1">
                    Estación asignada
                  </label>
                  <select
                    value={station}
                    onChange={(e) => setStation(e.target.value)}
                    className={inputCls}
                  >
                    {stationSelectOptions.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[var(--dash-text-secondary)] block mb-1">
                    Turno habitual
                  </label>
                  <select
                    value={shift}
                    onChange={(e) => setShift(e.target.value as Shift)}
                    className={inputCls}
                  >
                    {(Object.keys(SHIFT_LABELS) as Shift[]).map((s) => (
                      <option key={s} value={s}>
                        {SHIFT_LABELS[s].label} ({SHIFT_LABELS[s].hours})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Notas */}
              <div>
                <label className="text-[11px] font-medium text-[var(--dash-text-secondary)] block mb-1">
                  Notas internas de supervisión
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Acuerdos de turno, preferencias o disponibilidad especial..."
                  className="w-full p-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] resize-none focus:outline-none focus:border-[var(--dash-gold-border)]"
                />
              </div>

              {/* Seguridad */}
              <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-4 space-y-2.5">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--dash-text)]">
                  <KeyRound size={13} className="text-[var(--dash-gold-text)]" />
                  Restablecer contraseña o PIN
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className={`${inputCls} flex-1`}
                  />
                  <button
                    type="button"
                    disabled={pwSaving}
                    onClick={handlePasswordChange}
                    className="h-9 px-4 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text)] hover:border-[var(--dash-gold-border)] shrink-0"
                  >
                    {pwSaving ? "Actualizando..." : "Actualizar"}
                  </button>
                </div>
                {pwMsg && (
                  <p
                    className={`text-[11px] ${
                      pwMsg.type === "ok"
                        ? "text-[var(--dash-success-text)]"
                        : "text-[var(--dash-danger-text)]"
                    }`}
                  >
                    {pwMsg.text}
                  </p>
                )}
              </div>
            </div>
          )}

          {tab === "schedule" && (
            <div className="space-y-3">
              {/* Presets de 1 clic */}
              <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--dash-text)]">
                    <CalendarClock size={14} className="text-[var(--dash-gold-text)]" />
                    Plantillas rápidas
                  </p>
                  <span className="text-[11px] text-[var(--dash-text-muted)] dash-tabular">
                    {activeDaysCount} días · {weeklyHours} h / sem
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SCHEDULE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applySchedulePreset(preset.id)}
                      className="px-3 py-1.5 rounded-lg text-[11px] font-medium border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-gold-text)] hover:border-[var(--dash-gold-border)] transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                {resolvedInitial.source === "shift" && !scheduleDirty && activeDaysCount === 0 && (
                  <p className="text-[11px] text-[var(--dash-accent-text)]">
                    Actualmente usa los días de su turno habitual en la tarjeta. Pulsa &quot;Cargar de turno&quot; para personalizarlos aquí.
                  </p>
                )}
              </div>

              {/* Días de la semana */}
              <div className="space-y-2">
                {DAYS_OF_WEEK.map((d) => {
                  const entry = schedule[d.key] || {
                    isAvailable: false,
                    shiftType: shift,
                    startTime: shift === "morning" ? "08:00" : shift === "afternoon" ? "16:00" : "20:00",
                    endTime: shift === "morning" ? "16:00" : shift === "afternoon" ? "00:00" : "04:00",
                    breakStart: "",
                    breakEnd: "",
                  };
                  const active = Boolean(entry.isAvailable);
                  const hours = calcDayDurationHours(entry);
                  const dayShiftType = active ? inferDayShiftType(entry, shift) || shift : null;
                  const colorStyle = dayShiftType ? SHIFT_COLOR_META[dayShiftType] : null;

                  return (
                    <div
                      key={d.key}
                      className={`rounded-xl border p-3 space-y-2.5 transition-colors ${
                        colorStyle
                          ? colorStyle.pillCls
                          : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <SwitchControl
                            checked={active}
                            onChange={(checked) => {
                              const resolvedShift = checked
                                ? inferDayShiftType(entry, shift) || shift
                                : "";
                              const shiftDefaults = resolvedShift
                                ? SHIFT_LABELS[resolvedShift as Shift]
                                : null;
                              setSchedule((prev) => ({
                                ...prev,
                                [d.key]: {
                                  ...entry,
                                  isAvailable: checked,
                                  shiftType: resolvedShift,
                                  startTime: entry.startTime || shiftDefaults?.defaultStart || "20:00",
                                  endTime: entry.endTime || shiftDefaults?.defaultEnd || "04:00",
                                },
                              }));
                              setScheduleDirty(true);
                            }}
                            label={`Disponible ${d.label}`}
                          />
                          <div>
                            <p className="text-xs font-semibold text-[var(--dash-text)]">
                              {d.label}
                            </p>
                            <p className="text-[11px] text-[var(--dash-text-muted)] dash-tabular">
                              {active && dayShiftType
                                ? `${SHIFT_COLOR_META[dayShiftType].label} (${hours} h)`
                                : "Franco / descanso"}
                            </p>
                          </div>
                        </div>

                        {active && (
                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            <select
                              aria-label={`Tipo de turno ${d.label}`}
                              value={dayShiftType || shift}
                              onChange={(e) => {
                                const nextShift = e.target.value as Shift;
                                const defaults = SHIFT_LABELS[nextShift];
                                setSchedule((prev) => ({
                                  ...prev,
                                  [d.key]: {
                                    ...entry,
                                    isAvailable: true,
                                    shiftType: nextShift,
                                    startTime: defaults.defaultStart,
                                    endTime: defaults.defaultEnd,
                                  },
                                }));
                                setScheduleDirty(true);
                              }}
                              className="h-8 px-2 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text)] text-[11px] font-medium"
                            >
                              <option value="morning">Diurno</option>
                              <option value="afternoon">Tarde</option>
                              <option value="night">Nocturno</option>
                              <option value="event">Evento</option>
                            </select>
                            <input
                              type="time"
                              aria-label={`Inicio ${d.label}`}
                              value={entry.startTime || "20:00"}
                              onChange={(e) => {
                                setSchedule((prev) => ({
                                  ...prev,
                                  [d.key]: { ...entry, startTime: e.target.value },
                                }));
                                setScheduleDirty(true);
                              }}
                              className="h-8 px-2 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text)] dash-tabular"
                            />
                            <span className="text-[var(--dash-text-muted)]">a</span>
                            <input
                              type="time"
                              aria-label={`Fin ${d.label}`}
                              value={entry.endTime || "04:00"}
                              onChange={(e) => {
                                setSchedule((prev) => ({
                                  ...prev,
                                  [d.key]: { ...entry, endTime: e.target.value },
                                }));
                                setScheduleDirty(true);
                              }}
                              className="h-8 px-2 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text)] dash-tabular"
                            />
                          </div>
                        )}
                      </div>

                      {active && (
                        <div className="flex items-center gap-2 text-[11px] text-[var(--dash-text-muted)] pl-12">
                          <span>Descanso (opc.):</span>
                          <input
                            type="time"
                            aria-label={`Inicio descanso ${d.label}`}
                            value={entry.breakStart || ""}
                            onChange={(e) => {
                              setSchedule((prev) => ({
                                ...prev,
                                [d.key]: { ...entry, breakStart: e.target.value },
                              }));
                              setScheduleDirty(true);
                            }}
                            className="h-7 px-2 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text)] dash-tabular"
                          />
                          <span>a</span>
                          <input
                            type="time"
                            aria-label={`Fin descanso ${d.label}`}
                            value={entry.breakEnd || ""}
                            onChange={(e) => {
                              setSchedule((prev) => ({
                                ...prev,
                                [d.key]: { ...entry, breakEnd: e.target.value },
                              }));
                              setScheduleDirty(true);
                            }}
                            className="h-7 px-2 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text)] dash-tabular"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === "permissions" && (
            <div className="space-y-3">
              <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-4 py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={15} className="text-[var(--dash-gold-text)] shrink-0" />
                  <p className="text-xs text-[var(--dash-text-secondary)] dash-tabular">
                    <strong className="text-[var(--dash-text)]">
                      {activePermissionsCount} / {ALL_PERMISSION_KEYS.length}
                    </strong>{" "}
                    permisos activos (formato servidor `modulo:accion`)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={applyRolePermissions}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] shrink-0 self-start sm:self-auto"
                >
                  <RotateCcw size={12} />
                  Aplicar base del rol
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {PERMISSION_GROUPS.map((group) => {
                  const gCount = group.permissions.filter((p) =>
                    Boolean(permissions[p.key])
                  ).length;
                  return (
                    <div
                      key={group.id}
                      className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[var(--dash-border)]">
                        <p className="text-xs font-semibold text-[var(--dash-text)]">
                          {group.title}
                        </p>
                        <span className="text-[11px] text-[var(--dash-text-muted)] dash-tabular">
                          {gCount}/{group.permissions.length}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {group.permissions.map((perm) => {
                          const enabled = Boolean(permissions[perm.key]);
                          return (
                            <div
                              key={perm.key}
                              className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[var(--dash-surface)] border border-[var(--dash-border)]"
                            >
                              <span className="text-[11px] text-[var(--dash-text-secondary)] truncate">
                                {perm.label}
                              </span>
                              <SwitchControl
                                checked={enabled}
                                onChange={(checked) =>
                                  setPermissions((prev) => ({
                                    ...prev,
                                    [perm.key]: checked,
                                  }))
                                }
                                label={perm.label}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === "history" && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3">
                  <p className="text-[11px] text-[var(--dash-text-muted)]">Registros</p>
                  <p className="text-lg font-bold text-[var(--dash-text)] dash-tabular mt-0.5">
                    {history.length}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3">
                  <p className="text-[11px] text-[var(--dash-text-muted)]">Horas totales</p>
                  <p className="text-lg font-bold text-[var(--dash-gold-text)] dash-tabular mt-0.5">
                    {formatHours(historyTotalHours)}
                  </p>
                </div>
              </div>

              {historyLoading ? (
                <div className="py-10 flex items-center justify-center gap-2 text-xs text-[var(--dash-text-muted)]">
                  <Loader2 size={14} className="animate-spin" />
                  Cargando asistencias...
                </div>
              ) : history.length === 0 ? (
                <div className="py-10 text-center space-y-1.5 rounded-xl border border-dashed border-[var(--dash-border)]">
                  <History size={20} className="mx-auto text-[var(--dash-text-muted)]" />
                  <p className="text-xs text-[var(--dash-text-muted)]">
                    Sin fichajes registrados para este colaborador.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {history.map((rec) => (
                    <div
                      key={rec._id}
                      className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[var(--dash-text)]">
                          {new Date(rec.date).toLocaleDateString("es-AR", {
                            weekday: "short",
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </p>
                        <p className="text-[11px] text-[var(--dash-text-muted)] dash-tabular inline-flex items-center gap-1.5 mt-0.5">
                          <Clock size={11} />
                          Entrada:{" "}
                          {rec.checkIn?.time
                            ? new Date(rec.checkIn.time).toLocaleTimeString("es-AR", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : "--"}{" "}
                          · Salida:{" "}
                          {rec.checkOut?.time
                            ? new Date(rec.checkOut.time).toLocaleTimeString("es-AR", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : "En curso"}
                        </p>
                      </div>
                      <span className="font-bold text-[var(--dash-gold-text)] dash-tabular shrink-0">
                        {rec.workedHours ? `${rec.workedHours.toFixed(1)} h` : rec.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 sm:px-5 border-t border-[var(--dash-border)] bg-[var(--dash-surface)] flex items-center justify-between gap-2">
          <span className="text-[11px] text-[var(--dash-text-muted)] hidden sm:inline">
            Presiona Esc para cerrar
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]"
            >
              Cerrar
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveProfile}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90 disabled:opacity-60"
            >
              {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
              Guardar ficha 360
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}

export default function EmployeeDetailDrawer({
  user,
  isOpen,
  shiftSchedules = [],
  onClose,
  onSave,
  onQuickCheckIn,
  onQuickCheckOut,
}: EmployeeDetailDrawerProps) {
  if (!isOpen || !user) return null;
  return (
    <DrawerContent
      key={user._id}
      user={user}
      shiftSchedules={shiftSchedules}
      onClose={onClose}
      onSave={onSave}
      onQuickCheckIn={onQuickCheckIn}
      onQuickCheckOut={onQuickCheckOut}
    />
  );
}
