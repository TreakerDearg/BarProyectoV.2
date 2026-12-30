import { useState } from "react";
import {
  AlertCircle,
  CalendarHeart,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Users,
  X,
} from "lucide-react";
import type { User as UserType } from "../../types/user";
import type {
  EventCategory,
  EventColorKey,
  EventMode,
  SpecialEvent,
  SpecialEventPayload,
} from "../../types/tracking";
import {
  createSpecialEvent,
  deleteSpecialEvent,
  updateSpecialEvent,
} from "../../services/trackingService";
import {
  EVENT_CATEGORY_META,
  EVENT_COLOR_META,
  formatShortEventDate,
  getEventStyle,
  toLocalISODate,
} from "../../utils/staffHelpers";
import { extractApiErrorMessage } from "../../../../utils/apiError";

interface SpecialEventsSectionProps {
  employees: UserType[];
  events: SpecialEvent[];
  onRefresh: () => Promise<void>;
}

interface EventDraft extends SpecialEventPayload {
  _id?: string;
}

const CATEGORY_OPTIONS: EventCategory[] = ["party", "holiday", "private", "general"];
const COLOR_OPTIONS: EventColorKey[] = ["violet", "gold", "cyan", "emerald", "rose"];

function createEmptyDraft(): EventDraft {
  const today = toLocalISODate();
  return {
    title: "",
    category: "party",
    colorKey: "violet",
    customColor: "",
    startDate: today,
    endDate: today,
    startTime: "21:00",
    endTime: "05:00",
    mode: "replace",
    minEmployees: 3,
    maxEmployees: 8,
    assignedEmployees: [],
    notes: "",
    isActive: true,
  };
}

export default function SpecialEventsSection({
  employees,
  events,
  onRefresh,
}: SpecialEventsSectionProps) {
  const activeEmployees = employees.filter((e) => e.isActive !== false);
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<EventDraft>(createEmptyDraft);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [sectionError, setSectionError] = useState<string | null>(null);

  const openCreate = () => {
    setDraft(createEmptyDraft());
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (ev: SpecialEvent) => {
    setDraft({
      _id: ev._id,
      title: ev.title,
      category: ev.category,
      colorKey: ev.colorKey || EVENT_CATEGORY_META[ev.category]?.defaultColor || "emerald",
      customColor: ev.customColor || "",
      startDate: ev.startDate,
      endDate: ev.endDate,
      startTime: ev.startTime,
      endTime: ev.endTime,
      mode: ev.mode,
      minEmployees: ev.minEmployees || 2,
      maxEmployees: ev.maxEmployees || 8,
      assignedEmployees: (ev.assignedEmployees || [])
        .map((emp) => (typeof emp === "string" ? emp : emp._id))
        .filter(Boolean),
      notes: ev.notes || "",
      isActive: ev.isActive !== false,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!draft.title.trim()) {
      setFormError("Ingresa un título para la fecha especial.");
      return;
    }
    if (!draft.startDate || !draft.endDate || draft.endDate < draft.startDate) {
      setFormError("La fecha de fin debe ser igual o posterior a la fecha de inicio.");
      return;
    }

    setSaving(true);
    try {
      const payload: SpecialEventPayload = {
        title: draft.title.trim(),
        category: draft.category,
        colorKey: draft.colorKey,
        customColor: draft.customColor?.trim() || "",
        startDate: draft.startDate,
        endDate: draft.endDate,
        startTime: draft.startTime,
        endTime: draft.endTime,
        mode: draft.mode,
        minEmployees: Math.max(1, Number(draft.minEmployees) || 1),
        maxEmployees: Math.max(
          Math.max(1, Number(draft.minEmployees) || 1),
          Number(draft.maxEmployees) || 2
        ),
        assignedEmployees: draft.assignedEmployees,
        notes: (draft.notes || "").trim(),
        isActive: draft.isActive !== false,
      };
      if (draft._id) {
        await updateSpecialEvent(draft._id, payload);
      } else {
        await createSpecialEvent(payload);
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      setFormError(extractApiErrorMessage(err, "No se pudo guardar la fecha especial."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setSectionError(null);
    try {
      await deleteSpecialEvent(id);
      setConfirmDeleteId(null);
      await onRefresh();
    } catch (err) {
      setSectionError(extractApiErrorMessage(err, "No se pudo eliminar la fecha especial."));
    }
  };

  const sortedEvents = [...events].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const previewStyle = getEventStyle({
    category: draft.category,
    colorKey: draft.colorKey,
    customColor: draft.customColor,
  });

  return (
    <section className="dash-panel p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[var(--dash-text)] inline-flex items-center gap-1.5">
            <CalendarHeart size={15} className="text-[var(--dash-accent-text)]" />
            Fechas especiales por eventos
          </h2>
          <p className="text-xs text-[var(--dash-text-muted)] mt-0.5">
            Resalta feriados, fiestas o eventos privados con código de color en la agenda, tarjetas y monitor en vivo.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-semibold border border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)] hover:opacity-90 self-start sm:self-auto"
        >
          <Plus size={14} />
          Nueva fecha especial
        </button>
      </div>

      {/* Leyenda rápida por categoría */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        {CATEGORY_OPTIONS.map((cat) => {
          const meta = EVENT_CATEGORY_META[cat];
          const color = EVENT_COLOR_META[meta.defaultColor];
          return (
            <span
              key={cat}
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] font-medium ${color.pillCls}`}
            >
              <span className={`w-2 h-2 rounded-full ${color.barCls}`} aria-hidden="true" />
              {meta.label}
            </span>
          );
        })}
      </div>

      {sectionError && (
        <div
          role="alert"
          className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-xs text-[var(--dash-danger-text)]"
        >
          <AlertCircle size={13} />
          {sectionError}
        </div>
      )}

      {sortedEvents.length === 0 ? (
        <div className="py-6 text-center rounded-xl border border-dashed border-[var(--dash-border)] space-y-1">
          <p className="text-xs font-medium text-[var(--dash-text)]">
            No hay fechas especiales cargadas
          </p>
          <p className="text-[11px] text-[var(--dash-text-muted)]">
            Agrega feriados, noches de DJ o eventos privados para reflejarlos en el calendario del equipo.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {sortedEvents.map((ev) => {
            const visual = getEventStyle(ev);
            const catMeta = EVENT_CATEGORY_META[ev.category] || EVENT_CATEGORY_META.general;
            const assignedCount = Array.isArray(ev.assignedEmployees)
              ? ev.assignedEmployees.length
              : 0;
            const confirming = confirmDeleteId === ev._id;

            return (
              <article
                key={ev._id}
                className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 flex flex-col gap-2 justify-between"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${visual.className}`}
                        style={visual.style}
                      >
                        {catMeta.short}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-md border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[10px] text-[var(--dash-text-muted)]">
                        {ev.mode === "replace" ? "Reemplaza" : "Suma"}
                      </span>
                    </div>
                    <h3 className="text-xs font-semibold text-[var(--dash-text)] truncate">
                      {ev.title}
                    </h3>
                    <p className="text-[11px] text-[var(--dash-text-muted)] dash-tabular">
                      {formatShortEventDate(ev.startDate, ev.endDate)} · {ev.startTime} - {ev.endTime}
                    </p>
                  </div>

                  {confirming ? (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 rounded-lg text-[10px] border border-[var(--dash-border)] bg-[var(--dash-surface)]"
                      >
                        No
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(ev._id)}
                        className="px-2 py-1 rounded-lg text-[10px] font-semibold bg-[var(--dash-danger)] text-white"
                      >
                        Sí
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(ev)}
                        aria-label={`Editar ${ev.title}`}
                        className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
                      >
                        <Pencil size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(ev._id)}
                        aria-label={`Eliminar ${ev.title}`}
                        className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-muted)] hover:text-[var(--dash-danger-text)]"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  )}
                </div>

                {ev.notes && (
                  <p className="text-[11px] text-[var(--dash-text-secondary)] line-clamp-2">
                    {ev.notes}
                  </p>
                )}

                <div className="pt-1.5 border-t border-[var(--dash-border)] flex items-center justify-between text-[11px] text-[var(--dash-text-muted)] dash-tabular">
                  <span className="inline-flex items-center gap-1">
                    <Users size={11} />
                    {assignedCount} asignados
                  </span>
                  <span>
                    Req: {ev.minEmployees} - {ev.maxEmployees}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[1px]"
        >
          <form
            onSubmit={handleSave}
            className="dash-panel w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="p-4 border-b border-[var(--dash-border)] flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${previewStyle.className}`}
                  style={previewStyle.style}
                >
                  {EVENT_CATEGORY_META[draft.category].short}
                </span>
                <h3 className="text-sm font-semibold text-[var(--dash-text)] truncate">
                  {draft._id ? "Editar fecha especial" : "Nueva fecha especial"}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
              >
                <X size={15} />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3.5 text-xs">
              {formError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]"
                >
                  <AlertCircle size={13} />
                  {formError}
                </div>
              )}

              <div>
                <label className="text-[11px] text-[var(--dash-text-muted)] block mb-1">
                  Título del evento
                </label>
                <input
                  value={draft.title}
                  onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Ej: Fiesta Electrónica, Año Nuevo, Boda Salón"
                  className="w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] text-[var(--dash-text-muted)] block mb-1">
                    Categoría
                  </label>
                  <select
                    value={draft.category}
                    onChange={(e) => {
                      const nextCat = e.target.value as EventCategory;
                      setDraft((p) => ({
                        ...p,
                        category: nextCat,
                        colorKey: EVENT_CATEGORY_META[nextCat].defaultColor,
                      }));
                    }}
                    className="w-full h-9 px-2.5 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)]"
                  >
                    {CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat} value={cat}>
                        {EVENT_CATEGORY_META[cat].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] text-[var(--dash-text-muted)] block mb-1">
                    Efecto en turnos regulares
                  </label>
                  <select
                    value={draft.mode}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, mode: e.target.value as EventMode }))
                    }
                    className="w-full h-9 px-2.5 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)]"
                  >
                    <option value="replace">Reemplazar turnos del día</option>
                    <option value="add">Sumar a los turnos regulares</option>
                  </select>
                </div>
              </div>

              {/* Color semántico + personalizado */}
              <div className="space-y-1.5">
                <p className="text-[11px] text-[var(--dash-text-muted)]">Código de color</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {COLOR_OPTIONS.map((ck) => {
                    const meta = EVENT_COLOR_META[ck];
                    const selected = !draft.customColor && draft.colorKey === ck;
                    return (
                      <button
                        key={ck}
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({ ...p, colorKey: ck, customColor: "" }))
                        }
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium ${
                          selected
                            ? `${meta.pillCls} ring-1 ring-current`
                            : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
                        }`}
                      >
                        <span className={`w-2.5 h-2.5 rounded-full ${meta.barCls}`} />
                        {meta.label}
                      </button>
                    );
                  })}

                  <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[11px] text-[var(--dash-text-secondary)] cursor-pointer">
                    <input
                      type="color"
                      aria-label="Color personalizado"
                      value={draft.customColor || EVENT_COLOR_META[draft.colorKey].hexPreview}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, customColor: e.target.value }))
                      }
                      className="w-4 h-4 rounded cursor-pointer bg-transparent border-0 p-0"
                    />
                    <span>Personalizado</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] text-[var(--dash-text-muted)] block mb-1">
                    Fecha inicio
                  </label>
                  <input
                    type="date"
                    value={draft.startDate}
                    onChange={(e) => {
                      const next = e.target.value;
                      setDraft((p) => ({
                        ...p,
                        startDate: next,
                        endDate: p.endDate < next ? next : p.endDate,
                      }));
                    }}
                    className="w-full h-9 px-2.5 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)] dash-tabular"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[var(--dash-text-muted)] block mb-1">
                    Fecha fin
                  </label>
                  <input
                    type="date"
                    value={draft.endDate}
                    onChange={(e) => setDraft((p) => ({ ...p, endDate: e.target.value }))}
                    className="w-full h-9 px-2.5 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)] dash-tabular"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="text-[11px] text-[var(--dash-text-muted)] block mb-1">
                    Inicio
                  </label>
                  <input
                    type="time"
                    value={draft.startTime}
                    onChange={(e) => setDraft((p) => ({ ...p, startTime: e.target.value }))}
                    className="w-full h-9 px-2 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)] dash-tabular"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[var(--dash-text-muted)] block mb-1">
                    Fin
                  </label>
                  <input
                    type="time"
                    value={draft.endTime}
                    onChange={(e) => setDraft((p) => ({ ...p, endTime: e.target.value }))}
                    className="w-full h-9 px-2 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)] dash-tabular"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[var(--dash-text-muted)] block mb-1">
                    Mínimo
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={draft.minEmployees}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, minEmployees: Number(e.target.value) }))
                    }
                    className="w-full h-9 px-2 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)] dash-tabular"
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
                      setDraft((p) => ({ ...p, maxEmployees: Number(e.target.value) }))
                    }
                    className="w-full h-9 px-2 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)] dash-tabular"
                  />
                </div>
              </div>

              <div>
                <p className="text-[11px] text-[var(--dash-text-muted)] mb-1.5 flex items-center gap-1">
                  <Users size={11} />
                  Personal asignado al evento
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
                              ? p.assignedEmployees.filter((id) => id !== emp._id)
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
                  Notas operativas (opcional)
                </label>
                <textarea
                  rows={2}
                  value={draft.notes || ""}
                  onChange={(e) => setDraft((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Ej: Barra extra en terraza, recepción desde las 20:30"
                  className="w-full p-2.5 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)] resize-none"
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
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] disabled:opacity-60"
              >
                {saving && <Loader2 size={13} className="animate-spin" />}
                Guardar evento
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
