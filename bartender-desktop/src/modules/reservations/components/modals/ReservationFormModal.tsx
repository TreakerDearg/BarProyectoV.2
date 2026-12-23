import { useEffect, useState, type FormEvent } from "react";
import {
  X,
  User,
  Phone,
  Mail,
  Users,
  DollarSign,
  Crown,
  Loader2,
  AlertCircle,
} from "lucide-react";
import type {
  GuestDietaryRestriction,
  Reservation,
  ReservationSource,
} from "../../types/reservation";
import {
  addHoursToLocalInput,
  getReservationId,
  getReservationTableId,
  getReservationTableRef,
  toLocalDateTimeInput,
} from "../../utils/reservationFormatters";
import ReservationTablePicker from "./ReservationTablePicker";
import ReservationDietaryEditor from "./ReservationDietaryEditor";

interface ReservationFormModalProps {
  isOpen: boolean;
  initialReservation: Reservation | null;
  busy: boolean;
  onClose: () => void;
  onSave: (payload: Partial<Reservation> & { _id?: string }) => Promise<void>;
}

const DURATION_PRESETS = [
  { hours: 1, label: "1h", tag: "Rápida" },
  { hours: 1.5, label: "1.5h", tag: "Normal" },
  { hours: 2, label: "2h", tag: "Estándar" },
  { hours: 3, label: "3h", tag: "Extendida" },
];

function getDefaultStartLocal(): string {
  const now = new Date();
  now.setMinutes(0, 0, 0);
  now.setHours(now.getHours() + 1);
  return toLocalDateTimeInput(now);
}

export default function ReservationFormModal(props: ReservationFormModalProps) {
  if (!props.isOpen) return null;
  const modalKey = props.initialReservation
    ? getReservationId(props.initialReservation) || "edit"
    : "new";

  return <ReservationFormContent key={modalKey} {...props} />;
}

function ReservationFormContent({
  initialReservation,
  busy,
  onClose,
  onSave,
}: ReservationFormModalProps) {
  const defaultStart = getDefaultStartLocal();
  const [customerName, setCustomerName] = useState(
    () => initialReservation?.customerName || ""
  );
  const [customerPhone, setCustomerPhone] = useState(
    () => initialReservation?.customerPhone || ""
  );
  const [customerEmail, setCustomerEmail] = useState(
    () => initialReservation?.customerEmail || ""
  );
  const [guests, setGuests] = useState(() =>
    Number(initialReservation?.guests || 2)
  );
  const [deposit, setDeposit] = useState(() =>
    Number(initialReservation?.deposit || 0)
  );
  const [isVIP, setIsVIP] = useState(() =>
    Boolean(initialReservation?.isVIP)
  );
  const [source, setSource] = useState<ReservationSource>(
    () => initialReservation?.source || "admin"
  );
  const [startLocal, setStartLocal] = useState(() =>
    initialReservation
      ? toLocalDateTimeInput(initialReservation.startTime)
      : defaultStart
  );
  const [endLocal, setEndLocal] = useState(() =>
    initialReservation
      ? toLocalDateTimeInput(initialReservation.endTime)
      : addHoursToLocalInput(defaultStart, 2)
  );
  const [selectedTableId, setSelectedTableId] = useState(() =>
    initialReservation ? getReservationTableId(initialReservation) || "" : ""
  );
  const [notes, setNotes] = useState(() => initialReservation?.notes || "");
  const [dietary, setDietary] = useState<GuestDietaryRestriction[]>(
    () => initialReservation?.guestDietaryRestrictions || []
  );
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [busy, onClose]);

  const startIso = startLocal ? new Date(startLocal).toISOString() : "";
  const endIso = endLocal ? new Date(endLocal).toISOString() : "";
  const isEditing = Boolean(initialReservation);
  const initialTableRef = initialReservation
    ? getReservationTableRef(initialReservation)
    : null;

  const handleStartChange = (nextStart: string) => {
    setStartLocal(nextStart);
    if (nextStart && (!endLocal || new Date(endLocal) <= new Date(nextStart))) {
      setEndLocal(addHoursToLocalInput(nextStart, 2));
    }
  };

  const applyDuration = (hours: number) => {
    if (!startLocal) return;
    setEndLocal(addHoursToLocalInput(startLocal, hours));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!customerName.trim()) {
      setFormError("Ingresa el nombre del cliente.");
      return;
    }
    if (!customerPhone.trim()) {
      setFormError("Ingresa un teléfono de contacto.");
      return;
    }
    if (!startLocal || !endLocal) {
      setFormError("Define la fecha y horario de check-in y salida.");
      return;
    }

    const sDate = new Date(startLocal);
    const eDate = new Date(endLocal);
    if (Number.isNaN(sDate.getTime()) || Number.isNaN(eDate.getTime()) || eDate <= sDate) {
      setFormError("La hora de salida debe ser posterior al ingreso.");
      return;
    }

    const cleanDietary = dietary
      .filter((d) => d.restrictions.length > 0 || (d.notes && d.notes.trim().length > 0))
      .map((d) => ({
        guestName: d.guestName.trim() || "Comensal",
        restrictions: d.restrictions,
        notes: d.notes?.trim() || undefined,
      }));

    try {
      await onSave({
        ...(isEditing && initialReservation ? { _id: getReservationId(initialReservation) } : {}),
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim() || undefined,
        guests: Math.max(1, Number(guests) || 1),
        deposit: Math.max(0, Number(deposit) || 0),
        isVIP,
        source,
        startTime: sDate.toISOString(),
        endTime: eDate.toISOString(),
        tableId: selectedTableId || null,
        notes: notes.trim() || undefined,
        guestDietaryRestrictions: cleanDietary,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "No se pudo guardar la reserva.");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reservation-form-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[var(--dash-border)] shrink-0">
          <div>
            <h2
              id="reservation-form-title"
              className="text-base font-semibold text-[var(--dash-text)]"
            >
              {isEditing ? "Editar reserva" : "Nueva reserva"}
            </h2>
            <p className="text-xs text-[var(--dash-text-muted)]">
              Completa datos del cliente, horario y asignación de mesa.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Cerrar formulario"
            className="p-1.5 rounded-lg text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-surface-subtle)] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Cuerpo */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {formError && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-xs font-medium text-[var(--dash-danger-text)]">
              <AlertCircle size={15} className="shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Cliente */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--dash-text-muted)]">
                Datos del cliente
              </span>
              <button
                type="button"
                onClick={() => setIsVIP((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                  isVIP
                    ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                    : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                }`}
              >
                <Crown size={13} />
                {isVIP ? "Cliente VIP activo" : "Marcar VIP"}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[var(--dash-text-secondary)]">
                  Nombre completo *
                </span>
                <div className="relative">
                  <User
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)]"
                  />
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ej. Ana Martínez"
                    className="w-full h-10 pl-9 pr-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-sm text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:outline-none focus:border-[var(--dash-gold-border)]"
                  />
                </div>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-[var(--dash-text-secondary)]">
                  Teléfono *
                </span>
                <div className="relative">
                  <Phone
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)]"
                  />
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+54 9 11..."
                    className="w-full h-10 pl-9 pr-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-sm text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:outline-none focus:border-[var(--dash-gold-border)] tabular-nums"
                  />
                </div>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-[var(--dash-text-secondary)]">
                  Email (opcional)
                </span>
                <div className="relative">
                  <Mail
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)]"
                  />
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="cliente@correo.com"
                    className="w-full h-10 pl-9 pr-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-sm text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:outline-none focus:border-[var(--dash-gold-border)]"
                  />
                </div>
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[var(--dash-text-secondary)]">
                    Invitados *
                  </span>
                  <div className="relative">
                    <Users
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)]"
                    />
                    <input
                      type="number"
                      min={1}
                      max={40}
                      required
                      value={guests}
                      onChange={(e) => setGuests(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full h-10 pl-9 pr-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-sm text-[var(--dash-text)] focus:outline-none focus:border-[var(--dash-gold-border)] tabular-nums"
                    />
                  </div>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[var(--dash-text-secondary)]">
                    Seña ($)
                  </span>
                  <div className="relative">
                    <DollarSign
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)]"
                    />
                    <input
                      type="number"
                      min={0}
                      step="100"
                      value={deposit}
                      onChange={(e) => setDeposit(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full h-10 pl-9 pr-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-sm text-[var(--dash-text)] focus:outline-none focus:border-[var(--dash-gold-border)] tabular-nums"
                    />
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Horario */}
          <div className="space-y-3 pt-3 border-t border-[var(--dash-border)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--dash-text-muted)]">
                Horario y duración
              </span>
              <div className="flex items-center gap-1.5">
                {(["admin", "web", "app"] as const).map((src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setSource(src)}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-medium border transition-colors ${
                      source === src
                        ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                        : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
                    }`}
                  >
                    {src === "admin" ? "Recepción" : src === "web" ? "Web" : "App"}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[var(--dash-text-secondary)]">
                  Ingreso (Check-in) *
                </span>
                <input
                  type="datetime-local"
                  required
                  value={startLocal}
                  onChange={(e) => handleStartChange(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-sm text-[var(--dash-text)] focus:outline-none focus:border-[var(--dash-gold-border)] tabular-nums"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-[var(--dash-text-secondary)]">
                  Salida estimada *
                </span>
                <input
                  type="datetime-local"
                  required
                  value={endLocal}
                  onChange={(e) => setEndLocal(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-sm text-[var(--dash-text)] focus:outline-none focus:border-[var(--dash-gold-border)] tabular-nums"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-[var(--dash-text-muted)]">
                Duración rápida:
              </span>
              {DURATION_PRESETS.map((preset) => (
                <button
                  key={preset.hours}
                  type="button"
                  onClick={() => applyDuration(preset.hours)}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] hover:border-[var(--dash-gold-border)] transition-colors tabular-nums"
                >
                  {preset.label} · {preset.tag}
                </button>
              ))}
            </div>
          </div>

          {/* Selector de mesa (Lista por zona | Ver plano) */}
          <div className="pt-3 border-t border-[var(--dash-border)]">
            <ReservationTablePicker
              startTimeIso={startIso}
              endTimeIso={endIso}
              guests={guests}
              selectedTableId={selectedTableId}
              onSelectTable={setSelectedTableId}
              initialTableRef={initialTableRef}
            />
          </div>

          {/* Restricciones dietéticas */}
          <div className="pt-3 border-t border-[var(--dash-border)]">
            <ReservationDietaryEditor value={dietary} onChange={setDietary} />
          </div>

          {/* Notas */}
          <div className="pt-3 border-t border-[var(--dash-border)]">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--dash-text-secondary)]">
                Notas operativas (opcional)
              </span>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Cumpleaños, mesa tranquila, silla para bebé, preferencias de bebida..."
                className="w-full p-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-sm text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:outline-none focus:border-[var(--dash-gold-border)] resize-none"
              />
            </label>
          </div>
        </form>

        {/* Pie fijo */}
        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] disabled:opacity-50 transition-colors"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={(e) => {
              const form = e.currentTarget.closest("div")?.previousElementSibling as HTMLFormElement | null;
              form?.requestSubmit();
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {busy && <Loader2 size={14} className="animate-spin" />}
            {isEditing ? "Guardar cambios" : "Registrar reserva"}
          </button>
        </div>
      </div>
    </div>
  );
}
