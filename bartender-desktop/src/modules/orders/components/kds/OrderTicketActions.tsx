import { useState } from "react";
import { Check, Edit3, Percent, Play, Trash2, XCircle } from "lucide-react";
import type { Order } from "../../types/order";
import { getOrderId, getOrderStatusLabel } from "../../utils/orderFormatters";

interface OrderTicketActionsProps {
  order: Order;
  isLoading: boolean;
  onStatusChange: (orderId: string, status: Order["status"]) => void;
  onEdit: (order: Order) => void;
  onDelete: (orderId: string) => void;
  onApplyDiscount?: (order: Order) => void;
}

export default function OrderTicketActions({
  order,
  isLoading,
  onStatusChange,
  onEdit,
  onDelete,
  onApplyDiscount,
}: OrderTicketActionsProps) {
  const [confirmMode, setConfirmMode] = useState<"cancel" | "delete" | null>(null);
  const orderId = getOrderId(order);

  if (!orderId) return null;

  if (confirmMode) {
    const isCancel = confirmMode === "cancel";
    return (
      <div className="flex items-center justify-between gap-2 border-t border-[var(--dash-border)] pt-3">
        <span className="text-xs font-medium text-[var(--dash-danger-text)]">
          {isCancel ? "¿Cancelar esta comanda?" : "¿Eliminar del historial?"}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => setConfirmMode(null)}
            className="rounded-md border border-[var(--dash-border)] bg-[var(--dash-surface-elevated)] px-2.5 py-1.5 text-xs font-semibold text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] min-h-[34px]"
          >
            Volver
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={() => {
              setConfirmMode(null);
              if (isCancel) {
                onStatusChange(orderId, "cancelled");
              } else {
                onDelete(orderId);
              }
            }}
            className="rounded-md border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] px-3 py-1.5 text-xs font-semibold text-[var(--dash-danger-text)] hover:brightness-110 min-h-[34px]"
          >
            {isCancel ? "Confirmar cancelación" : "Eliminar"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 border-t border-[var(--dash-border)] pt-3">
      {order.sessionStatus !== "closed" && order.status !== "cancelled" && onApplyDiscount && (
        <button
          type="button"
          disabled={isLoading}
          onClick={() => onApplyDiscount(order)}
          aria-label="Aplicar descuento a la comanda"
          title="Aplicar descuento"
          className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-elevated)] text-[var(--dash-gold-text)] hover:border-[var(--dash-gold-border)] hover:bg-[var(--dash-gold-tint)] transition-colors disabled:opacity-50"
        >
          <Percent className="h-4 w-4" />
        </button>
      )}

      {order.status === "pending" && (
        <button
          type="button"
          disabled={isLoading}
          onClick={() => onStatusChange(orderId, "in-progress")}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-[var(--dash-radius-control)] bg-[var(--dash-success)] text-[var(--dash-on-accent)] px-3.5 h-10 text-xs sm:text-sm font-semibold hover:brightness-105 transition-all disabled:opacity-50"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span>Iniciar comanda</span>
        </button>
      )}

      {order.status === "in-progress" && (
        <button
          type="button"
          disabled={isLoading}
          onClick={() => onStatusChange(orderId, "completed")}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-[var(--dash-radius-control)] bg-[var(--dash-accent)] hover:bg-[var(--dash-accent-hover)] text-[var(--dash-on-accent)] px-3.5 h-10 text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50"
        >
          <Check className="h-4 w-4" />
          <span>Marcar entregada</span>
        </button>
      )}

      {(order.status === "completed" || order.status === "cancelled") && (
        <div
          className={`inline-flex flex-1 items-center justify-center rounded-[var(--dash-radius-control)] border px-3 h-10 text-xs font-semibold ${
            order.status === "completed"
              ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
              : "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]"
          }`}
        >
          {getOrderStatusLabel(order.status)}
        </div>
      )}

      {order.sessionStatus !== "closed" && order.status !== "cancelled" && onApplyDiscount && (
        <button
          type="button"
          disabled={isLoading}
          onClick={() => onApplyDiscount(order)}
          aria-label="Aplicar descuento a la comanda"
          title="Aplicar descuento"
          className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-elevated)] text-[var(--dash-gold-text)] hover:border-[var(--dash-gold-border)] hover:bg-[var(--dash-gold-tint)] transition-colors disabled:opacity-50"
        >
          <Percent className="h-4 w-4" />
        </button>
      )}

      {order.status === "pending" && (
        <button
          type="button"
          disabled={isLoading}
          onClick={() => onEdit(order)}
          aria-label="Editar ítems de la comanda"
          title="Editar ítems"
          className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-elevated)] text-[var(--dash-text-secondary)] hover:border-[var(--dash-gold-border)] hover:text-[var(--dash-gold-text)] transition-colors disabled:opacity-50"
        >
          <Edit3 className="h-4 w-4" />
        </button>
      )}

      {(order.status === "pending" || order.status === "in-progress") && (
        <button
          type="button"
          disabled={isLoading}
          onClick={() => setConfirmMode("cancel")}
          aria-label="Cancelar comanda"
          title="Cancelar comanda"
          className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-elevated)] text-[var(--dash-text-secondary)] hover:border-[var(--dash-danger-border)] hover:text-[var(--dash-danger-text)] transition-colors disabled:opacity-50"
        >
          <XCircle className="h-4 w-4" />
        </button>
      )}

      {(order.status === "completed" || order.status === "cancelled") && (
        <button
          type="button"
          disabled={isLoading}
          onClick={() => setConfirmMode("delete")}
          aria-label="Eliminar comanda del historial"
          title="Eliminar del historial"
          className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-elevated)] text-[var(--dash-text-secondary)] hover:border-[var(--dash-danger-border)] hover:text-[var(--dash-danger-text)] transition-colors disabled:opacity-50"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
