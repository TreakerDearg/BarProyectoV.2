import { Check, Layers, Tag, Trash2 } from "lucide-react";
import type { Order, SelectedItem } from "../../types/discounts";
import type { DiscountScope } from "../../hooks/useDiscount";
import {
  formatCurrency,
  formatNaturalTitle,
  formatShortOrderCode,
  getOrderTableDisplay,
  getReasonLabel,
} from "../../utils/discountFormatters";

interface ManualOrderItemsProps {
  order: Order;
  items: SelectedItem[];
  scope: DiscountScope;
  onScopeChange: (scope: DiscountScope) => void;
  onToggleItem: (itemId: string) => void;
  onToggleAll: () => void;
  canRemoveDiscount: boolean;
  removingDiscountId: string | null;
  onRemoveDiscount: (discountId: string) => void;
}

export default function ManualOrderItems({
  order,
  items,
  scope,
  onScopeChange,
  onToggleItem,
  onToggleAll,
  canRemoveDiscount,
  removingDiscountId,
  onRemoveDiscount,
}: ManualOrderItemsProps) {
  const allSelected = items.length > 0 && items.every((i) => i.selected);
  const existingDiscounts = order.discounts || [];

  return (
    <section className="dash-panel p-4 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[var(--dash-text)]">
            {getOrderTableDisplay(order)} · Orden {formatShortOrderCode(order._id)}
          </h2>
          <p className="text-[11px] text-[var(--dash-text-muted)]">
            Elige si el descuento aplica a toda la comanda o a productos específicos.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-0.5">
          {(
            [
              { id: "order", label: "Toda la orden" },
              { id: "items", label: "Por ítems" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onScopeChange(opt.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                scope === opt.id
                  ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                  : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Selector de ítems cuando scope === "items" */}
      {scope === "items" && (
        <div className="flex items-center justify-between text-[11px] text-[var(--dash-text-muted)]">
          <span>
            {items.filter((i) => i.selected).length} de {items.length} seleccionados
          </span>
          <button
            type="button"
            onClick={onToggleAll}
            className="inline-flex items-center gap-1 font-semibold text-[var(--dash-gold-text)] hover:underline"
          >
            <Layers size={12} />
            {allSelected ? "Desmarcar todos" : "Seleccionar todos"}
          </button>
        </div>
      )}

      {/* Ítems de la comanda */}
      <div className="space-y-1.5 max-h-56 overflow-y-auto dash-scrollbar pr-0.5">
        {items.map((item) => {
          const lineTotal = Number(item.price || 0) * Number(item.quantity || 1);
          const selectable = scope === "items";
          const checked = scope === "order" ? true : item.selected;

          return (
            <button
              key={item._id}
              type="button"
              disabled={!selectable}
              onClick={() => selectable && onToggleItem(item._id)}
              className={`w-full flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition-colors ${
                selectable && item.selected
                  ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)]"
                  : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]"
              } ${!selectable ? "cursor-default" : "hover:border-[var(--dash-border-strong)]"}`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {selectable && (
                  <span
                    className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                      checked
                        ? "border-[var(--dash-gold)] bg-[var(--dash-gold)] text-[#09090b]"
                        : "border-[var(--dash-border-strong)] bg-[var(--dash-surface)]"
                    }`}
                  >
                    {checked && <Check size={11} strokeWidth={3} />}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[var(--dash-text)] truncate">
                    {formatNaturalTitle(item.name)}
                  </p>
                  <p className="text-[11px] text-[var(--dash-text-muted)] dash-tabular">
                    {item.quantity}x · {formatCurrency(item.price)} c/u
                  </p>
                </div>
              </div>

              <span className="text-xs font-semibold text-[var(--dash-text)] dash-tabular shrink-0">
                {formatCurrency(lineTotal)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Descuentos ya aplicados a la orden */}
      {existingDiscounts.length > 0 && (
        <div className="pt-2 border-t border-[var(--dash-border)] space-y-2">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--dash-success-text)]">
            <Tag size={12} />
            Descuentos activos en esta orden
          </p>
          <div className="space-y-1.5">
            {existingDiscounts.map((disc, idx) => {
              const discId = disc._id || disc.promotionId || String(idx);
              const label = disc.promotionName || getReasonLabel(disc.reason);
              return (
                <div
                  key={`${discId}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] px-3 py-1.5 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-medium text-[var(--dash-success-text)] truncate block">
                      {label}
                    </span>
                    {disc.note && (
                      <span className="text-[10px] text-[var(--dash-text-muted)] truncate block">
                        {disc.note}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-bold text-[var(--dash-success-text)] dash-tabular">
                      -{formatCurrency(disc.amount)}
                    </span>
                    {canRemoveDiscount && disc._id && (
                      <button
                        type="button"
                        disabled={removingDiscountId === disc._id}
                        onClick={() => onRemoveDiscount(disc._id!)}
                        title="Revertir descuento"
                        aria-label="Revertir descuento"
                        className="p-1 rounded-md text-[var(--dash-text-muted)] hover:text-[var(--dash-danger-text)] hover:bg-[var(--dash-danger-tint)] transition-colors disabled:opacity-40"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
