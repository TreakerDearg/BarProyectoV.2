import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  History,
  KeyRound,
  Loader2,
  Save,
  X,
} from "lucide-react";
import type {
  Role,
  Shift,
  User as UserType,
  UserSchedule,
} from "../types/user";
import {
  getUserAttendance,
  type AttendanceRecord,
} from "../services/attendanceService";
import { changePassword } from "../services/userService";
import {
  PERMISSION_GROUPS,
} from "../constants/permissionDefinitions";
import {
  DAYS_OF_WEEK,
  ROLE_META,
  calcDayDurationHours,
  getInitials,
} from "../utils/staffHelpers";

interface EmployeeDetailDrawerProps {
  user: UserType | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (userId: string, updates: Partial<UserType>) => Promise<void>;
}

const STATIONS_BY_ROLE: Record<string, string[]> = {
  bartender: ["Barra principal", "Barra cócteles y VIP", "Barra terraza"],
  waiter: ["Salón principal", "Terraza exterior", "Sector VIP"],
  kitchen: ["Cocina y fuegos", "Partida fría y tapas", "Pase"],
  cashier: ["Caja central", "Caja barra"],
  admin: ["Administración y control", "Supervisión general"],
};

function DrawerContent({
  user,
  onClose,
  onSave,
}: {
  user: UserType;
  onClose: () => void;
  onSave: (userId: string, updates: Partial<UserType>) => Promise<void>;
}) {
  const [tab, setTab] = useState<"profile" | "schedule" | "permissions" | "history">("profile");
  const [name, setName] = useState(user.name || "");
  const [email, setEmail] = useState(user.email || "");
  const [phone, setPhone] = useState(user.phone || "");
  const [role, setRole] = useState<Role>(user.role || "waiter");
  const [shift, setShift] = useState<Shift>(user.shift || "night");
  const [station, setStation] = useState(
    user.station || ROLE_META[user.role]?.stationFallback || "Salón principal"
  );
  const [hourlyRate, setHourlyRate] = useState<string>(
    user.hourlyRate ? String(user.hourlyRate) : ""
  );
  const [isActive, setIsActive] = useState(user.isActive !== false);
  const [notes, setNotes] = useState(user.notes || "");
  const [schedule, setSchedule] = useState<UserSchedule>(user.schedule || {});
  const [permissions, setPermissions] = useState<Record<string, boolean>>(
    (user.permissions as Record<string, boolean>) || {}
  );

  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [pwSaving, setPwSaving] = useState(false);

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
      setFeedback({ type: "ok", text: "Ficha guardada correctamente." });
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
        aria-label={`Ficha de ${user.name}`}
        className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-[var(--dash-border)] bg-[var(--dash-surface)] shadow-2xl"
      >
        {/* Header */}
        <div className="p-4 border-b border-[var(--dash-border)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] flex items-center justify-center text-sm font-bold shrink-0">
              {getInitials(user.name)}
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-[var(--dash-text)] truncate">
                {user.name}
              </h2>
              <p className="text-xs text-[var(--dash-text-muted)] truncate">
                {user.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
          >
            <X size={16} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 px-4 pt-2 border-b border-[var(--dash-border)] overflow-x-auto">
          {(
            [
              { id: "profile", label: "Perfil" },
              { id: "schedule", label: `Horario (${weeklyHours}h)` },
              { id: "permissions", label: "Permisos" },
              { id: "history", label: "Asistencia" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-2 text-xs font-medium border-b-2 whitespace-nowrap transition-colors ${tab === t.id
                  ? "border-[var(--dash-gold)] text-[var(--dash-gold-text)]"
                  : "border-transparent text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {feedback && (
            <div
              role={feedback.type === "err" ? "alert" : "status"}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium ${feedback.type === "ok"
                  ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                  : "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]"
                }`}
            >
              {feedback.type === "ok" ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />}
              {feedback.text}
            </div>
          )}

          {tab === "profile" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-3.5 py-2.5">
                <span className="text-xs font-medium text-[var(--dash-text)]">
                  Estado de la cuenta
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isActive}
                  onClick={() => setIsActive((v) => !v)}
                  className="inline-flex items-center gap-2 text-xs font-medium text-[var(--dash-text-secondary)]"
                >
                  <span
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${isActive
                        ? "border-[var(--dash-success-border)] bg-[var(--dash-success)]"
                        : "border-[var(--dash-border)] bg-[var(--dash-surface)]"
                      }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${isActive ? "translate-x-[18px]" : "translate-x-[2px]"
                        }`}
                    />
                  </span>
                  <span>{isActive ? "Activa" : "Suspendida"}</span>
                </button>
              </div>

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
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+54 9 ..." className={inputCls} />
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
                    placeholder="Opcional (para costo real)"
                    className={`${inputCls} dash-tabular`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[var(--dash-text-secondary)] block mb-1">
                    Rol operativo
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as Role)}
                    className={inputCls}
                  >
                    <option value="admin">Administrador</option>
                    <option value="bartender">Bartender</option>
                    <option value="waiter">Mozo / Salón</option>
                    <option value="kitchen">Cocina</option>
                    <option value="cashier">Caja</option>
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
                    <option value="morning">Mañana (08:00 - 16:00)</option>
                    <option value="afternoon">Tarde (16:00 - 00:00)</option>
                    <option value="night">Noche (20:00 - 04:00)</option>
                    <option value="event">Evento especial</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-medium text-[var(--dash-text-secondary)] block mb-1">
                  Estación asignada
                </label>
                <select
                  value={station}
                  onChange={(e) => setStation(e.target.value)}
                  className={inputCls}
                >
                  {(STATIONS_BY_ROLE[role] || ["Salón principal"]).map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-medium text-[var(--dash-text-secondary)] block mb-1">
                  Notas internas
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Acuerdos de turno, disponibilidad o preferencias..."
                  className="w-full p-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] resize-none focus:outline-none focus:border-[var(--dash-gold-border)]"
                />
              </div>

              {/* Cambio de PIN / contraseña */}
              <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3.5 space-y-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--dash-text)]">
                  <KeyRound size={13} className="text-[var(--dash-gold-text)]" />
                  Restablecer contraseña o PIN
                </p>
                <div className="flex gap-2">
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
                    className="h-9 px-3.5 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text)] hover:border-[var(--dash-gold-border)] shrink-0"
                  >
                    {pwSaving ? "..." : "Actualizar"}
                  </button>
                </div>
                {pwMsg && (
                  <p
                    className={`text-[11px] ${pwMsg.type === "ok"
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
            <div className="space-y-2.5">
              {DAYS_OF_WEEK.map((d) => {
                const entry = schedule[d.key] || {
                  isAvailable: false,
                  startTime: "20:00",
                  endTime: "04:00",
                };
                return (
                  <div
                    key={d.key}
                    className={`rounded-xl border p-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between ${entry.isAvailable
                        ? "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)]"
                        : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]"
                      }`}
                  >
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--dash-text)]">
                      <input
                        type="checkbox"
                        checked={Boolean(entry.isAvailable)}
                        onChange={(e) =>
                          setSchedule((prev) => ({
                            ...prev,
                            [d.key]: {
                              isAvailable: e.target.checked,
                              startTime: entry.startTime || "20:00",
                              endTime: entry.endTime || "04:00",
                            },
                          }))
                        }
                      />
                      <span>{d.label}</span>
                    </label>

                    {entry.isAvailable ? (
                      <div className="flex items-center gap-2 text-xs">
                        <input
                          type="time"
                          value={entry.startTime || "20:00"}
                          onChange={(e) =>
                            setSchedule((prev) => ({
                              ...prev,
                              [d.key]: { ...entry, startTime: e.target.value },
                            }))
                          }
                          className="h-8 px-2 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text)] dash-tabular"
                        />
                        <span className="text-[var(--dash-text-muted)]">a</span>
                        <input
                          type="time"
                          value={entry.endTime || "04:00"}
                          onChange={(e) =>
                            setSchedule((prev) => ({
                              ...prev,
                              [d.key]: { ...entry, endTime: e.target.value },
                            }))
                          }
                          className="h-8 px-2 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text)] dash-tabular"
                        />
                      </div>
                    ) : (
                      <span className="text-[11px] text-[var(--dash-text-muted)]">
                        Franco / descanso
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === "permissions" && (
            <div className="space-y-3">
              <p className="text-[11px] text-[var(--dash-text-muted)]">
                Claves alineadas directamente con el motor de permisos del servidor (`modulo:accion`).
              </p>
              {PERMISSION_GROUPS.map((group) => (
                <div
                  key={group.id}
                  className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 space-y-2"
                >
                  <p className="text-xs font-semibold text-[var(--dash-text)]">
                    {group.title}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {group.permissions.map((perm) => {
                      const enabled = Boolean(permissions[perm.key]);
                      return (
                        <label
                          key={perm.key}
                          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--dash-surface)] border border-[var(--dash-border)] text-[11px]"
                        >
                          <span className="truncate text-[var(--dash-text-secondary)]">
                            {perm.label}
                          </span>
                          <input
                            type="checkbox"
                            checked={enabled}
                            onChange={(e) =>
                              setPermissions((prev) => ({
                                ...prev,
                                [perm.key]: e.target.checked,
                              }))
                            }
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === "history" && (
            <div className="space-y-2">
              {historyLoading ? (
                <div className="py-10 flex items-center justify-center gap-2 text-xs text-[var(--dash-text-muted)]">
                  <Loader2 size={14} className="animate-spin" />
                  Cargando asistencias...
                </div>
              ) : history.length === 0 ? (
                <div className="py-10 text-center space-y-1.5">
                  <History size={20} className="mx-auto text-[var(--dash-text-muted)]" />
                  <p className="text-xs text-[var(--dash-text-muted)]">
                    Sin fichajes registrados para este colaborador.
                  </p>
                </div>
              ) : (
                history.map((rec) => (
                  <div
                    key={rec._id}
                    className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[var(--dash-text)]">
                        {new Date(rec.date).toLocaleDateString("es-AR", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                      <p className="text-[11px] text-[var(--dash-text-muted)] dash-tabular">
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
                    <span className="font-semibold text-[var(--dash-gold-text)] dash-tabular">
                      {rec.workedHours ? `${rec.workedHours.toFixed(1)} h` : rec.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[var(--dash-border)] flex items-center justify-end gap-2">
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
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90 disabled:opacity-60"
          >
            {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
            Guardar ficha
          </button>
        </div>
      </aside>
    </div>
  );
}

export default function EmployeeDetailDrawer({
  user,
  isOpen,
  onClose,
  onSave,
}: EmployeeDetailDrawerProps) {
  if (!isOpen || !user) return null;
  return <DrawerContent key={user._id} user={user} onClose={onClose} onSave={onSave} />;
}
