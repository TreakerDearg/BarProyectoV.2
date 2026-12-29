import { useMemo, useState } from "react";
import { Check, DollarSign, Percent, X } from "lucide-react";
import type { TableOrder } from "../../types/table";

export interface TableDiscountSubmission {
  type: "PERCENT" | "FLAT";
  value: number;
  reason: string;
  note?: string;
  targetOrderId: "all" | string;
}

interface DiscountModalProps {
  subtotal: number;
  orders?: TableOrder[];
  onApplyDiscount: (discount: TableDiscountSubmission) => void;
  onClose: () => void;
}

const DISCOUNT_PRESETS = [
  { type: "PERCENT" as const, value: 10, label: "10%" },
  { type: "PERCENT" as const, value: 15, label: "15%" },
  { type: "PERCENT" as const, value: 20, label: "20%" },
  { type: "FLAT" as const, value: 500, label: "$500" },
  { type: "FLAT" as const, value: 1000, label: "$1.000" },
];

const REASONS = [
  { value: "COMP", label: "Cortesía de la casa" },
  { value: "WAIT_TIME", label: "Demora en servicio" },
  { value: "QUALITY_ISSUE", label: "Incidencia en producto" },
  { value: "EMPLOYEE", label: "Beneficio de personal" },
  { value: "OTHER", label: "Otro motivo" },
];

export default function DiscountModal({
  subtotal,
  orders = [],
  onApplyDiscount,
  onClose,
}: DiscountModalProps) {
  const openOrders = useMemo(
    () => orders.filter((o) => o.sessionStatus === "open" && o.status !== "cancelled" && o.total > 0),
    [orders]
  );

  const [targetOrderId, setTargetOrderId] = useState<"all" | string>(
    openOrders.length === 1 ? openOrders[0]._id : "all"
  );
  const [selectedPreset, setSelectedPreset] = useState<(typeof DISCOUNT_PRESETS)[number] | null>(null);
  const [selectedReason, setSelectedReason] = useState("COMP");
  const [isCustom, setIsCustom] = useState(false);
  const [customType, setCustomType] = useState<"PERCENT" | "FLAT">("PERCENT");
  const [customValue, setCustomValue] = useState(0);
  const [note, setNote] = useState("");

  const effectiveSubtotal = useMemo(() => {
    if (targetOrderId === "all") return subtotal;
    const found = openOrders.find((o) => o._id === targetOrderId);
    return found ? Number(found.total || 0) : subtotal;
  }, [targetOrderId, openOrders, subtotal]);

  const discountAmount = isCustom
    ? customType === "PERCENT"
      ? (effectiveSubtotal * customValue) / 100
      : customValue
    : selectedPreset
      ? selectedPreset.type === "PERCENT"
        ? (effectiveSubtotal * selectedPreset.value) / 100
        : selectedPreset.value
      : 0;

  const finalTotal = Math.max(0, effectiveSubtotal - discountAmount);
  const isValid =
    Boolean(selectedReason) &&
    effectiveSubtotal > 0 &&
    discountAmount > 0 &&
    discountAmount <= effectiveSubtotal &&
    (isCustom ? customValue > 0 : selectedPreset !== null);

  const handleApply = () => {
    if (!isValid) return;
    if (isCustom) {
      onApplyDiscount({
        type: customType,
        value: customValue,
        reason: selectedReason,
        note: note.trim() || undefined,
        targetOrderId,
      });
    } else if (selectedPreset) {
      onApplyDiscount({
        type: selectedPreset.type,
        value: selectedPreset.value,
        reason: selectedReason,
        note: note.trim() || undefined,
        targetOrderId,
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Aplicar descuento"
    >
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface)] p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-[var(--dash-border)] pb-3">
          <div>
            <h3 className="text-base font-bold text-[var(--dash-text)]">
              Aplicar descuento
            </h3>
            <p className="text-xs text-[var(--dash-text-muted)] dash-tabular">
              Base seleccionada: ${effectiveSubtotal.toLocaleString("es-AR")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar descuentos"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--dash-border)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Selector de alcance cuando la mesa tiene más de 1 comanda abierta */}
        {openOrders.length > 1 && (
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-[var(--dash-text-secondary)]">
              Aplicar sobre
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setTargetOrderId("all")}
                className={`rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                  targetOrderId === "all"
                    ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                    : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]"
                }`}
              >
                <p className="font-semibold">Toda la mesa</p>
                <p className="text-[11px] opacity-80 dash-tabular">
                  {openOrders.length} comandas · ${subtotal.toLocaleString("es-AR")}
                </p>
              </button>
              {openOrders.map((ord) => {
                const active = targetOrderId === ord._id;
                return (
                  <button
                    key={ord._id}
                    type="button"
                    onClick={() => setTargetOrderId(ord._id)}
                    className={`rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                      active
                        ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                        : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]"
                    }`}
                  >
                    <p className="font-semibold dash-tabular">
                      Orden #{ord._id.slice(-4).toUpperCase()}
                    </p>
                    <p className="text-[11px] opacity-80 dash-tabular">
                      ${Number(ord.total || 0).toLocaleString("es-AR")}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Presets */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--dash-text-secondary)]">
              Importe o porcentaje
            </span>
            <button
              type="button"
              onClick={() => {
                setIsCustom((v) => !v);
                setSelectedPreset(null);
              }}
              className="text-xs font-semibold text-[var(--dash-accent-text)] hover:underline"
            >
              {isCustom ? "Usar valores rápidos" : "Personalizar"}
            </button>
          </div>

          {!isCustom ? (
            <div className="grid grid-cols-3 gap-2">
              {DISCOUNT_PRESETS.map((preset) => {
                const active =
                  selectedPreset?.type === preset.type &&
                  selectedPreset?.value === preset.value;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setSelectedPreset(preset)}
                    className={`rounded-xl border py-2.5 text-sm font-bold transition-colors dash-tabular ${
                      active
                        ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                        : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex gap-2">
              <div className="flex rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-1">
                <button
                  type="button"
                  onClick={() => setCustomType("PERCENT")}
                  aria-label="Porcentaje"
                  className={`flex h-8 w-9 items-center justify-center rounded-lg ${
                    customType === "PERCENT"
                      ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                      : "text-[var(--dash-text-muted)]"
                  }`}
                >
                  <Percent className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setCustomType("FLAT")}
                  aria-label="Monto fijo"
                  className={`flex h-8 w-9 items-center justify-center rounded-lg ${
                    customType === "FLAT"
                      ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                      : "text-[var(--dash-text-muted)]"
                  }`}
                >
                  <DollarSign className="h-4 w-4" />
                </button>
              </div>

              <input
                type="number"
                min={1}
                step="0.01"
                value={customValue || ""}
                onChange={(e) => setCustomValue(Number(e.target.value) || 0)}
                placeholder={customType === "PERCENT" ? "Ej: 15" : "Ej: 1500"}
                className="h-10 flex-1 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-3 text-sm font-semibold text-[var(--dash-text)] dash-tabular focus:border-[var(--dash-accent)] focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* Motivo */}
        <div>
          <label
            htmlFor="discount-reason-select"
            className="block text-xs font-semibold text-[var(--dash-text-secondary)] mb-1.5"
          >
            Motivo del descuento
          </label>
          <select
            id="discount-reason-select"
            value={selectedReason}
            onChange={(e) => setSelectedReason(e.target.value)}
            className="dash-select w-full"
          >
            {REASONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        {/* Nota */}
        <div>
          <label
            htmlFor="discount-note-input"
            className="block text-xs font-semibold text-[var(--dash-text-secondary)] mb-1.5"
          >
            Observación opcional
          </label>
          <input
            id="discount-note-input"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Detalle para auditoría..."
            className="h-10 w-full rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-3 text-sm text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:border-[var(--dash-accent)] focus:outline-none"
          />
        </div>

        {/* Resumen */}
        <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 text-xs space-y-1">
          <div className="flex justify-between">
            <span className="text-[var(--dash-text-muted)]">Descuento</span>
            <span className="font-bold text-[var(--dash-success-text)] dash-tabular">
              -${discountAmount.toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between text-sm font-bold">
            <span className="text-[var(--dash-text)]">Nuevo total</span>
            <span className="text-[var(--dash-gold-text)] dash-tabular">
              ${finalTotal.toFixed(2)}
            </span>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-10 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-sm font-semibold text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!isValid}
            onClick={handleApply}
            className="inline-flex flex-1 h-10 items-center justify-center gap-1.5 rounded-xl bg-[var(--dash-gold)] text-sm font-bold text-[#09090B] hover:brightness-105 disabled:opacity-45"
          >
            <Check className="h-4 w-4" />
            <span>Aplicar</span>
          </button>
        </div>
      </div>
    </div>
  );
}
