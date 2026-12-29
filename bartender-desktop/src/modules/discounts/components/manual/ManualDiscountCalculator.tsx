import { DollarSign, Percent, RotateCcw } from "lucide-react";
import type { DiscountType } from "../../types/discounts";

interface ManualDiscountCalculatorProps {
  type: DiscountType;
  valueInput: string;
  onTypeChange: (type: DiscountType) => void;
  onValueChange: (val: string) => void;
  onAppendNumber: (num: string) => void;
  onRemoveLast: () => void;
  onReset: () => void;
}

const PERCENT_PRESETS = [10, 15, 20, 25, 50];
const FLAT_PRESETS = [500, 1000, 2000, 5000];

export default function ManualDiscountCalculator({
  type,
  valueInput,
  onTypeChange,
  onValueChange,
  onAppendNumber,
  onRemoveLast,
  onReset,
}: ManualDiscountCalculatorProps) {
  const presets = type === "PERCENT" ? PERCENT_PRESETS : FLAT_PRESETS;
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0"];

  return (
    <section className="dash-panel p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--dash-text)]">
          Importe del descuento
        </span>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
        >
          <RotateCcw size={12} />
          Limpiar
        </button>
      </div>

      {/* Selector de tipo */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onTypeChange("PERCENT")}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-semibold transition-colors ${
            type === "PERCENT"
              ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
              : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
          }`}
        >
          <Percent size={14} />
          Porcentaje (%)
        </button>
        <button
          type="button"
          onClick={() => onTypeChange("FLAT")}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-semibold transition-colors ${
            type === "FLAT"
              ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
              : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
          }`}
        >
          <DollarSign size={14} />
          Monto fijo ($)
        </button>
      </div>

      {/* Presets rápidos */}
      <div className="flex flex-wrap gap-1.5">
        {presets.map((preset) => {
          const active = Number(valueInput) === preset;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => onValueChange(String(preset))}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors dash-tabular ${
                active
                  ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                  : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
              }`}
            >
              {type === "PERCENT" ? `${preset}%` : `$${preset.toLocaleString("es-AR")}`}
            </button>
          );
        })}
      </div>

      {/* Display editable + teclado compacto */}
      <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-4 py-2.5 flex items-center justify-between">
        <span className="text-xs text-[var(--dash-text-muted)]">
          {type === "PERCENT" ? "Porcentaje" : "Monto a descontar"}
        </span>
        <div className="flex items-baseline gap-1 text-2xl font-bold text-[var(--dash-gold-text)] dash-tabular">
          {type === "FLAT" && <span className="text-base">$</span>}
          <span>{valueInput}</span>
          {type === "PERCENT" && <span className="text-base">%</span>}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {keys.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => onAppendNumber(k)}
            className="h-9 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-sm font-semibold text-[var(--dash-text)] hover:border-[var(--dash-gold-border)] transition-colors dash-tabular"
          >
            {k}
          </button>
        ))}
        <button
          type="button"
          onClick={onRemoveLast}
          aria-label="Borrar último dígito"
          className="h-9 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-danger-text)] hover:border-[var(--dash-danger-border)] flex items-center justify-center transition-colors"
        >
          <DeleteIcon />
        </button>
      </div>
    </section>
  );
}

function DeleteIcon() {
  return <BackspaceFallback />;
}

function BackspaceFallback() {
  return (
    <span className="text-xs font-semibold">Borrar</span>
  );
}
