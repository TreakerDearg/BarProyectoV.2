import { ChevronRight, Gift, MessageSquare } from "lucide-react";
import type { OrderItem, OrderItemStatus } from "../../types/order";
import {
  getItemDisplayName,
  getNextQuickStatus,
  ITEM_STATUS_LABELS,
} from "../../utils/orderFormatters";

interface OrderTicketItemRowProps {
  item: OrderItem;
  isSelected: boolean;
  isClosedOrder: boolean;
  isUpdating: boolean;
  onSelect: () => void;
  onQuickAdvance: (nextStatus: Exclude<OrderItemStatus, "cancelled">) => void;
}

const STATUS_STYLE: Record<OrderItemStatus, string> = {
  pending: "bg-[var(--dash-surface-elevated)] text-[var(--dash-text-secondary)] border-[var(--dash-border)]",
  preparing: "bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)] border-[var(--dash-warning-border)]",
  ready: "bg-[var(--dash-success-tint)] text-[var(--dash-success-text)] border-[var(--dash-success-border)]",
  served: "bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)] border-[var(--dash-accent-border)]",
  cancelled: "bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)] border-[var(--dash-danger-border)]",
};

export default function OrderTicketItemRow({
  item,
  isSelected,
  isClosedOrder,
  isUpdating,
  onSelect,
  onQuickAdvance,
}: OrderTicketItemRowProps) {
  const displayName = getItemDisplayName(item);
  const quickAction = !isClosedOrder ? getNextQuickStatus(item.status) : null;

  return (
    <div
      className={`rounded-lg border transition-colors ${
        isSelected
          ? "border-[var(--dash-accent)] bg-[var(--dash-accent-tint)]"
          : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] hover:border-[var(--dash-border-strong)]"
      }`}
    >
      <div className="flex items-center gap-2 p-2.5">
        {/* Botón principal de selección */}
        <button
          type="button"
          onClick={onSelect}
          className="flex flex-1 items-start gap-2.5 text-left min-w-0"
        >
          <span className="mt-0.5 flex h-6 min-w-[26px] shrink-0 items-center justify-center rounded-md border border-[var(--dash-border)] bg-[var(--dash-surface)] px-1.5 text-xs font-bold text-[var(--dash-text)] dash-tabular">
            {item.quantity}x
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-semibold text-[var(--dash-text)] leading-snug">
                {displayName}
              </span>
              {item.isReward && (
                <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]">
                  <Gift className="h-2.5 w-2.5" />
                  Canje
                </span>
              )}
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-medium ${STATUS_STYLE[item.status]}`}
              >
                {ITEM_STATUS_LABELS[item.status]}
              </span>
              {item.variantName && (
                <span className="text-xs text-[var(--dash-text-muted)]">
                  · {item.variantName}
                </span>
              )}
            </div>
          </div>
        </button>

        {/* Botón rápido de avance de estado (hermano, no anidado) */}
        {quickAction && (
          <button
            type="button"
            disabled={isUpdating}
            onClick={() => onQuickAdvance(quickAction.next)}
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--dash-border-strong)] bg-[var(--dash-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--dash-text)] hover:border-[var(--dash-accent)] hover:text-[var(--dash-accent-text)] transition-colors disabled:opacity-50 min-h-[32px]"
            title={`Cambiar a ${quickAction.label}`}
          >
            <span>{isUpdating ? "..." : quickAction.label}</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Nota / modificación especial */}
      {item.notes && (
        <div className="flex items-start gap-1.5 border-t border-[var(--dash-border)] px-3 py-1.5 text-xs text-[var(--dash-warning-text)] bg-[var(--dash-warning-tint)] rounded-b-lg">
          <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span className="leading-snug">{item.notes}</span>
        </div>
      )}
    </div>
  );
}
