import { useState } from "react";
import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Users,
  X,
} from "lucide-react";
import type { User as UserType, Shift } from "../../types/user";
import type { ShiftSchedule } from "../../types/tracking";
import {
  createShiftSchedule,
  deleteShiftSchedule,
  generateShiftAssignments,
  updateShiftSchedule,
} from "../../services/trackingService";
import { DAYS_OF_WEEK, SHIFT_LABELS } from "../../utils/staffHelpers";

interface ShiftPlannerSectionProps {
  employees: UserType[];
  schedules: ShiftSchedule[];
  onRefresh: () => Promise<void>;
}

const MODULE_OPTIONS = [
  "orders",
  "tables",
  "reservations",
  "inventory",
  "menus",
  "discounts",
  "employees",
  "cashier",
  "roulette",
] as const;

const MODULE_LABELS: Record<string, string> = {
  orders: "Pedidos",
  tables: "Mesas",
  reservations: "Reservas",
  inventory: "Inventario",
  menus: "Cartas",
  discounts: "Descuentos",
  employees: "Personal",
  cashier: "Caja",
  roulette: "Ruleta",
};

function todayISO(): string {
  return new Date().toISOString().split("T")[0];
}

function addDaysISO(base: string, days: number): string {
  const d = new Date(`${base}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

interface ScheduleDraft {
  _id?: string;
  shiftType: Shift;
  startTime: string;
  endTime: string;
  minEmployees: number;
  maxEmployees: number;
  priority: number;
  description: string;
  modules: string[];
  applicableDays: string[];
  assignedEmployees: string[];
}

const EMPTY_DRAFT: ScheduleDraft = {
  shiftType: "night",
  startTime: "20:00",
  endTime: "04:00",
  minEmployees: 2,
  maxEmployees: 6,
  priority: 1,
  description: "",
  modules: ["orders", "tables"],
  applicableDays: ["thursday", "friday", "saturday"],
  assignedEmployees: [],
};

export default function ShiftPlannerSection({
  employees,
  schedules,
  onRefresh,
}: ShiftPlannerSectionProps) {
  const activeEmployees = employees.filter((e) => e.isActive !== false);

  // Generador de agenda
  const [startDate, setStartDate] = useState(todayISO());
  const [endDate, setEndDate] = useState(() => addDaysISO(todayISO(), 6));
  const [targetEmployeeIds, setTargetEmployeeIds] = useState<string[]>([]);
  const [selectedShiftId, setSelectedShiftId] = useState<string>("");
  const [overwrite, setOverwrite] = useState(false);
  const [applyToProfiles, setApplyToProfiles] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Modal crear/editar plantilla de turno
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<ScheduleDraft>(EMPTY_DRAFT);
  const [savingDraft, setSavingDraft] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const toggleTargetEmployee = (id: string) => {
    setTargetEmployeeIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!startDate || !endDate || endDate < startDate) {
      setFeedback({
        type: "error",
        text: "Revisa el rango de fechas: 'Hasta' debe ser igual o posterior a 'Desde'.",
      });
      return;
    }

    setGenerating(true);
    try {
      const res = await generateShiftAssignments({
        startDate,
        endDate,
        shiftId: selectedShiftId || undefined,
        employeeIds: targetEmployeeIds.length > 0 ? targetEmployeeIds : undefined,
        overwrite,
        applyToProfiles,
      });
      setFeedback({
        type: "success",
        text: `Agenda generada: ${res.created ?? 0} creadas, ${res.updated ?? 0} actualizadas, ${res.skipped ?? 0} omitidas.`,
      });
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "No se pudo generar la agenda de turnos.",
      });
    } finally {
      setGenerating(false);
    }
  };

  const openCreateModal = () => {
    setDraft({ ...EMPTY_DRAFT });
    setModalOpen(true);
  };

  const openEditModal = (s: ShiftSchedule) => {
    setDraft({
      _id: s._id,
      shiftType: s.shiftType,
      startTime: s.startTime,
      endTime: s.endTime,
      minEmployees: s.minEmployees || 1,
      maxEmployees: s.maxEmployees || 5,
      priority: s.priority || 1,
      description: s.description || "",
      modules: Array.isArray(s.modules) ? [...s.modules] : [],
      applicableDays: Array.isArray(s.applicableDays) ? [...s.applicableDays] : [],
      assignedEmployees: (s.assignedEmployees || []).map((emp) =>
        typeof emp === "string" ? emp : String((emp as { _id?: unknown })._id ?? "")
      ).filter(Boolean),
    });
    setModalOpen(true);
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingDraft(true);
    setFeedback(null);
    try {
      const payload = {
        shiftType: draft.shiftType,
        startTime: draft.startTime,
        endTime: draft.endTime,
        minEmployees: Math.max(1, Number(draft.minEmployees) || 1),
        maxEmployees: Math.max(
          Math.max(1, Number(draft.minEmployees) || 1),
          Number(draft.maxEmployees) || 5
        ),
        priority: Math.min(10, Math.max(1, Number(draft.priority) || 1)),
        description: draft.description.trim(),
        modules: draft.modules,
        applicableDays: draft.applicableDays,
        assignedEmployees: draft.assignedEmployees,
        isActive: true,
      };
      if (draft._id) {
        await updateShiftSchedule(draft._id, payload);
      } else {
        await createShiftSchedule(payload);
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "No se pudo guardar la plantilla de turno.",
      });
    } finally {
      setSavingDraft(false);
    }
  };

  const handleDeleteSchedule = async (id: string) => {
    try {
      await deleteShiftSchedule(id);
      setConfirmDeleteId(null);
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error ? err.message : "No se pudo eliminar el turno.",
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Generador de agenda (inspirado en Shift Planner) */}
      <form onSubmit={handleGenerate} className="dash-panel p-5 space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[var(--dash-text)]">
              Generador de agenda
            </h2>
            <p className="text-xs text-[var(--dash-text-muted)] mt-0.5">
              Crea asignaciones reales desde tus plantillas activas de turno.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-semibold border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] hover:opacity-90 self-start sm:self-auto"
          >
            <Plus size={14} />
            Nueva plantilla de turno
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label
              htmlFor="gen-start"
              className="text-xs font-medium text-[var(--dash-text-secondary)] block mb-1"
            >
              Desde
            </label>
            <input
              id="gen-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] dash-tabular"
            />
          </div>

          <div>
            <label
              htmlFor="gen-end"
              className="text-xs font-medium text-[var(--dash-text-secondary)] block mb-1"
            >
              Hasta
            </label>
            <input
              id="gen-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] dash-tabular"
            />
          </div>

          <div>
            <label
              htmlFor="gen-shift"
              className="text-xs font-medium text-[var(--dash-text-secondary)] block mb-1"
            >
              Plantilla de turno
            </label>
            <select
              id="gen-shift"
              value={selectedShiftId}
              onChange={(e) => setSelectedShiftId(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)]"
            >
              <option value="">Todas las plantillas activas</option>
              {schedules.map((s) => (
                <option key={s._id} value={s._id}>
                  {SHIFT_LABELS[s.shiftType]?.label || s.shiftType} ({s.startTime} - {s.endTime})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Selección de colaboradores */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--dash-text-secondary)] font-medium">
              Colaboradores a incluir
            </span>
            <button
              type="button"
              onClick={() =>
                setTargetEmployeeIds(
                  targetEmployeeIds.length === activeEmployees.length
                    ? []
                    : activeEmployees.map((e) => e._id)
                )
              }
              className="text-[11px] font-medium text-[var(--dash-gold-text)] hover:underline"
            >
              {targetEmployeeIds.length === activeEmployees.length
                ? "Usar plantilla del turno"
                : "Seleccionar todos"}
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {activeEmployees.map((emp) => {
              const selected = targetEmployeeIds.includes(emp._id);
              return (
                <button
                  key={emp._id}
                  type="button"
                  onClick={() => toggleTargetEmployee(emp._id)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                    selected
                      ? "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]"
                      : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                  }`}
                >
                  {emp.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Opciones + CTA */}
        <div className="pt-3 border-t border-[var(--dash-border)] flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="inline-flex items-center gap-2 text-[var(--dash-text-secondary)]">
              <input
                type="checkbox"
                checked={overwrite}
                onChange={(e) => setOverwrite(e.target.checked)}
              />
              <span>Actualizar agenda existente</span>
            </label>
            <label className="inline-flex items-center gap-2 text-[var(--dash-text-secondary)]">
              <input
                type="checkbox"
                checked={applyToProfiles}
                onChange={(e) => setApplyToProfiles(e.target.checked)}
              />
              <span>Aplicar al perfil del empleado</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={generating || schedules.length === 0}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-5 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90 disabled:opacity-50"
          >
            {generating ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <CalendarPlus size={14} />
            )}
            Generar agenda
          </button>
        </div>

        {feedback && (
          <div
            role={feedback.type === "error" ? "alert" : "status"}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-medium ${
              feedback.type === "success"
                ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                : "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 size={14} />
            ) : (
              <AlertCircle size={14} />
            )}
            {feedback.text}
          </div>
        )}
      </form>

      {/* Plantillas de turno */}
      {schedules.length === 0 ? (
        <div className="dash-panel py-12 text-center space-y-2">
          <Clock size={22} className="mx-auto text-[var(--dash-text-muted)]" />
          <p className="text-sm font-medium text-[var(--dash-text)]">
            No hay plantillas de turno registradas
          </p>
          <p className="text-xs text-[var(--dash-text-muted)]">
            Crea una plantilla (Mañana, Tarde, Noche o Evento) para poder generar agendas.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {schedules.map((s) => {
            const assignedCount = Array.isArray(s.assignedEmployees)
              ? s.assignedEmployees.length
              : 0;
            const label = SHIFT_LABELS[s.shiftType]?.label || s.shiftType;
            const confirming = confirmDeleteId === s._id;

            return (
              <article key={s._id} className="dash-panel p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--dash-text)]">
                      {label}
                    </h3>
                    <p className="text-xs text-[var(--dash-text-muted)] dash-tabular mt-0.5">
                      {s.startTime} - {s.endTime}
                      {s.description ? ` · ${s.description}` : ""}
                    </p>
                  </div>

                  {confirming ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 rounded-lg text-[11px] border border-[var(--dash-border)]"
                      >
                        No
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSchedule(s._id)}
                        className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-[var(--dash-danger)] text-white"
                      >
                        Eliminar
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(s)}
                        aria-label={`Editar ${label}`}
                        className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(s._id)}
                        aria-label={`Eliminar ${label}`}
                        className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-danger-text)]"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Cobertura */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-2.5">
                    <p className="text-[10px] text-[var(--dash-text-muted)]">Personal</p>
                    <p className="text-sm font-bold text-[var(--dash-text)] dash-tabular">
                      {assignedCount} / {s.maxEmployees}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-2.5">
                    <p className="text-[10px] text-[var(--dash-text-muted)]">Mínimo</p>
                    <p className="text-sm font-bold text-[var(--dash-gold-text)] dash-tabular">
                      {s.minEmployees}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-2.5">
                    <p className="text-[10px] text-[var(--dash-text-muted)]">Prioridad</p>
                    <p className="text-sm font-bold text-[var(--dash-accent-text)] dash-tabular">
                      {s.priority}
                    </p>
                  </div>
                </div>

                {/* Días aplicables */}
                {(s.applicableDays?.length ?? 0) > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {s.applicableDays!.map((dk) => {
                      const found = DAYS_OF_WEEK.find((d) => d.key === dk);
                      return (
                        <span
                          key={dk}
                          className="px-2 py-0.5 rounded-full text-[10px] font-medium border border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]"
                        >
                          {found?.short || dk}
                        </span>
                      );
                    })}
                  </div>
                )}

                {/* Módulos */}
                {(s.modules?.length ?? 0) > 0 && (
                  <div className="flex flex-wrap gap-1 pt-2 border-t border-[var(--dash-border)]">
                    {s.modules.map((mod) => (
                      <span
                        key={mod}
                        className="px-2 py-0.5 rounded-md text-[10px] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]"
                      >
                        {MODULE_LABELS[mod] || mod}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Modal crear / editar plantilla */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[1px]">
          <form
            onSubmit={handleSaveSchedule}
            className="dash-panel w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="p-4 border-b border-[var(--dash-border)] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[var(--dash-text)]">
                {draft._id ? "Editar plantilla de turno" : "Nueva plantilla de turno"}
              </h3>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
              >
                <X size={15} />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="text-[11px] text-[var(--dash-text-muted)] block mb-1">
                    Tipo
                  </label>
                  <select
                    value={draft.shiftType}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        shiftType: e.target.value as Shift,
                      }))
                    }
                    className="w-full h-9 px-2.5 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)]"
                  >
                    <option value="morning">Mañana</option>
                    <option value="afternoon">Tarde</option>
                    <option value="night">Noche</option>
                    <option value="event">Evento</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-[var(--dash-text-muted)] block mb-1">
                    Inicio
                  </label>
                  <input
                    type="time"
                    value={draft.startTime}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, startTime: e.target.value }))
                    }
                    className="w-full h-9 px-2.5 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)] dash-tabular"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[var(--dash-text-muted)] block mb-1">
                    Fin
                  </label>
                  <input
                    type="time"
                    value={draft.endTime}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, endTime: e.target.value }))
                    }
                    className="w-full h-9 px-2.5 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)] dash-tabular"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="text-[11px] text-[var(--dash-text-muted)] block mb-1">
                    Mínimo
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={draft.minEmployees}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        minEmployees: Number(e.target.value),
                      }))
                    }
                    className="w-full h-9 px-2.5 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)] dash-tabular"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[var(--dash-text-muted)] block mb-1">
                    Máximo
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={draft.maxEmployees}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        maxEmployees: Number(e.target.value),
                      }))
                    }
                    className="w-full h-9 px-2.5 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)] dash-tabular"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[var(--dash-text-muted)] block mb-1">
                    Prioridad (1-10)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={draft.priority}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        priority: Number(e.target.value),
                      }))
                    }
                    className="w-full h-9 px-2.5 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)] dash-tabular"
                  />
                </div>
              </div>

              <div>
                <p className="text-[11px] text-[var(--dash-text-muted)] mb-1.5">
                  Días aplicables
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS_OF_WEEK.map((d) => {
                    const active = draft.applicableDays.includes(d.key);
                    return (
                      <button
                        key={d.key}
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            applicableDays: active
                              ? p.applicableDays.filter((x) => x !== d.key)
                              : [...p.applicableDays, d.key],
                          }))
                        }
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                          active
                            ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                            : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
                        }`}
                      >
                        {d.short}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-[11px] text-[var(--dash-text-muted)] mb-1.5">
                  Módulos activos durante este turno
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {MODULE_OPTIONS.map((mod) => {
                    const active = draft.modules.includes(mod);
                    return (
                      <button
                        key={mod}
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            modules: active
                              ? p.modules.filter((x) => x !== mod)
                              : [...p.modules, mod],
                          }))
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border ${
                          active
                            ? "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]"
                            : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
                        }`}
                      >
                        {MODULE_LABELS[mod]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-[11px] text-[var(--dash-text-muted)] mb-1.5 flex items-center gap-1">
                  <Users size={11} />
                  Plantilla fija del turno
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeEmployees.map((emp) => {
                    const active = draft.assignedEmployees.includes(emp._id);
                    return (
                      <button
                        key={emp._id}
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            assignedEmployees: active
                              ? p.assignedEmployees.filter((x) => x !== emp._id)
                              : [...p.assignedEmployees, emp._id],
                          }))
                        }
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium border ${
                          active
                            ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                            : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
                        }`}
                      >
                        {emp.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-[11px] text-[var(--dash-text-muted)] block mb-1">
                  Descripción (opcional)
                </label>
                <input
                  value={draft.description}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Ej: Servicio principal fin de semana"
                  className="w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)]"
                />
              </div>
            </div>

            <div className="p-4 border-t border-[var(--dash-border)] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingDraft}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] disabled:opacity-60"
              >
                {savingDraft && <Loader2 size={13} className="animate-spin" />}
                Guardar turno
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
