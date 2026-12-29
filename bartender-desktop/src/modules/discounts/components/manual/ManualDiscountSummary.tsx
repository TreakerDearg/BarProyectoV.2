import { Check, Loader2, ShieldCheck } from "lucide-react";
import type { DailyLimitInfo, DiscountReason } from "../../types/discounts";
import { DISCOUNT_REASON_META, formatCurrency } from "../../utils/discountFormatters";

interface ManualDiscountSummaryProps {
  orderSubtotal: number;
  existingDiscountsTotal: number;
  targetSubtotal: number;
  discountAmount: number;
  finalOrderTotal: number;
  reason: DiscountReason;
  onReasonChange: (reason: DiscountReason) => void;
  note: string;
  onNoteChange: (note: string) => void;
  isValid: boolean;
  validationMessage?: string;
  busy: boolean;
  onApply: () => void;
  showMetrics: boolean;
  dailyLimit: DailyLimitInfo | null;
}

const REASON_KEYS: DiscountReason[] = [
  "WAIT_TIME",
  "QUALITY_ISSUE",
  "COMP",
  "EMPLOYEE",
  "OTHER",
];

export default function ManualDiscountSummary({
  orderSubtotal,
  existingDiscountsTotal,
  targetSubtotal,
  discountAmount,
  finalOrderTotal,
  reason,
  onReasonChange,
  note,
  onNoteChange,
  isValid,
  validationMessage,
  busy,
  onApply,
  showMetrics,
  dailyLimit,
}: ManualDiscountSummaryProps) {
  const limitPct =
    dailyLimit && dailyLimit.maxAmount > 0
      ? Math.min(100, Math.round((dailyLimit.remainingAmount / dailyLimit.maxAmount) * 100))
      : 100;

  return (
    <div className="space-y-4">
      {/* Resumen numérico real */}
      <section className="dash-panel p-4 space-y-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--dash-text-muted)]">
          Resumen de la cuenta
        </h2>

        <div className="space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[var(--dash-text-muted)]">Subtotal de la orden</span>
            <span className="font-semibold text-[var(--dash-text)] dash-tabular">
              {formatCurrency(orderSubtotal)}
            </span>
          </div>

          {existingDiscountsTotal > 0 && (
            <div className="flex items-center justify-between">
              <span className="text-[var(--dash-text-muted)]">Descuentos ya aplicados</span>
              <span className="font-semibold text-[var(--dash-success-text)] dash-tabular">
                -{formatCurrency(existingDiscountsTotal)}
              </span>
            </div>
          )}

          {targetSubtotal !== orderSubtotal - existingDiscountsTotal && (
            <div className="flex items-center justify-between">
              <span className="text-[var(--dash-text-muted)]">Base seleccionada</span>
              <span className="font-medium text-[var(--dash-text-secondary)] dash-tabular">
                {formatCurrency(targetSubtotal)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-[var(--dash-text-muted)]">Nuevo descuento</span>
            <span className="font-bold text-[var(--dash-gold-text)] dash-tabular">
              -{formatCurrency(discountAmount)}
            </span>
          </div>

          <div className="pt-2 border-t border-[var(--dash-border)] flex items-center justify-between">
            <span className="text-sm font-semibold text-[var(--dash-text)]">Total final</span>
            <span className="text-xl font-bold text-[var(--dash-text)] dash-tabular">
              {formatCurrency(finalOrderTotal)}
            </span>
          </div>
        </div>

        {showMetrics && dailyLimit && (
          <div className="pt-2.5 border-t border-[var(--dash-border)] space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 text-[var(--dash-text-muted)]">
                <ShieldCheck size={12} />
                Cupo diario ({dailyLimit.role})
              </span>
              <span className="font-semibold text-[var(--dash-text)] dash-tabular">
                {formatCurrency(dailyLimit.remainingAmount)} / {formatCurrency(dailyLimit.maxAmount)}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[var(--dash-surface-subtle)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--dash-success)] transition-all"
                style={{ width: `${limitPct}%` }}
              />
            </div>
          </div>
        )}
      </section>

      {/* Motivo y nota */}
      <section className="dash-panel p-4 space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--dash-text-muted)]">
          Motivo y respaldo
        </h2>

        <div className="space-y-1.5">
          {REASON_KEYS.map((key) => {
            const meta = DISCOUNT_REASON_META[key];
            const active = reason === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onReasonChange(key)}
                className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                  active
                    ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)]"
                    : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] hover:border-[var(--dash-border-strong)]"
                }`}
              >
                <div className="min-w-0">
                  <p
                    className={`text-xs font-semibold ${
                      active ? "text-[var(--dash-gold-text)]" : "text-[var(--dash-text)]"
                    }`}
                  >
                    {meta.label}
                  </p>
                  <p className="text-[11px] text-[var(--dash-text-muted)] truncate">
                    {meta.description}
                  </p>
                </div>
                {active && (
                  <span className="w-5 h-5 rounded-full bg-[var(--dash-gold)] text-[#09090b] flex items-center justify-center shrink-0">
                    <Check size={12} strokeWidth={3} />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <label className="block space-y-1">
          <span className="text-[11px] font-medium text-[var(--dash-text-muted)]">
            Notas adicionales (opcional)
          </span>
          <textarea
            rows={2}
            maxLength={500}
            value={note}
            onChange={(e) => onNoteChange(e.target.value)}
            placeholder="Detalle para auditoría o gerencia..."
            className="w-full p-2.5 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:outline-none focus:border-[var(--dash-gold-border)] resize-none"
          />
        </label>

        {validationMessage && (
          <p className="text-[11px] text-[var(--dash-warning-text)]">{validationMessage}</p>
        )}

        <button
          type="button"
          disabled={!isValid || busy}
          onClick={onApply}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90 disabled:opacity-40 transition-opacity"
        >
          {busy && <Loader2 size={14} className="animate-spin" />}
          Aplicar descuento
        </button>
      </section>
    </div>
  );
}
