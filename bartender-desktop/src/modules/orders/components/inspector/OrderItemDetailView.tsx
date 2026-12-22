import { CheckCircle2, Clock, Flame, Loader2, MessageSquare, Sparkles, UtensilsCrossed, X } from "lucide-react";
import type { Order, OrderItem, OrderItemStatus } from "../../types/order";
import { getItemDisplayName, getOrderId, getOrderItemId, getTableDisplay } from "../../utils/orderFormatters";

interface OrderItemDetailViewProps {
  order: Order;
  item: OrderItem;
  isUpdating: boolean;
  onStatusChange: (
    orderId: string,
    itemId: string,
    status: Exclude<OrderItemStatus, "cancelled">
  ) => void;
  onCloseSelection: () => void;
}

const STATUS_BUTTONS: {
  id: Exclude<OrderItemStatus, "cancelled">;
  label: string;
  icon: typeof Clock;
  activeClass: string;
}[] = [
  {
    id: "pending",
    label: "Pendiente",
    icon: Clock,
    activeClass: "border-[var(--dash-border-strong)] bg-[var(--dash-surface-elevated)] text-[var(--dash-text)]",
  },
  {
    id: "preparing",
    label: "Preparando",
    icon: Flame,
    activeClass: "border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)]",
  },
  {
    id: "ready",
    label: "Listo",
    icon: CheckCircle2,
    activeClass: "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]",
  },
  {
    id: "served",
    label: "Servido",
    icon: UtensilsCrossed,
    activeClass: "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]",
  },
];

export default function OrderItemDetailView({
  order,
  item,
  isUpdating,
  onStatusChange,
  onCloseSelection,
}: OrderItemDetailViewProps) {
  const orderId = getOrderId(order);
  const itemId = getOrderItemId(item);
  const tableInfo = getTableDisplay(order);
  const displayName = getItemDisplayName(item);
  const isClosed = order.status === "completed" || order.status === "cancelled";

  const stationLabel =
    item.type === "food" ? "Cocina" : item.type === "menu" ? "Menú" : "Barra";

  return (
    <div className="space-y-4 border-b border-[var(--dash-border)] pb-4">
      {/* Cabecera */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--dash-text-muted)]">
            <span className="font-semibold text-[var(--dash-gold-text)]">
              {tableInfo.title}
            </span>
            <span>·</span>
            <span>{stationLabel}</span>
            <span>·</span>
            <span className="dash-tabular font-semibold text-[var(--dash-text-secondary)]">
              {item.quantity} {item.quantity === 1 ? "unidad" : "unidades"}
            </span>
          </div>
          <h2 className="mt-1 text-lg font-bold text-[var(--dash-text)] leading-snug">
            {displayName}
          </h2>
          {item.variantName && (
            <span className="mt-1.5 inline-flex items-center gap-1 rounded-md border border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] px-2 py-0.5 text-xs font-medium text-[var(--dash-accent-text)]">
              <Sparkles className="h-3 w-3" />
              {item.variantName}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onCloseSelection}
          aria-label="Volver al resumen del servicio"
          title="Cerrar detalle"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Nota / modificación */}
      {item.notes && (
        <div className="flex items-start gap-2 rounded-lg border border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] px-3 py-2 text-xs text-[var(--dash-warning-text)]">
          <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <div className="min-w-0">
            <p className="font-semibold">Indicaciones especiales</p>
            <p className="mt-0.5 leading-relaxed">{item.notes}</p>
          </div>
        </div>
      )}

      {/* Cambio directo de estado */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[var(--dash-text-secondary)]">
            Estado de preparación
          </span>
          {isUpdating && (
            <span className="inline-flex items-center gap-1 text-xs text-[var(--dash-text-muted)]">
              <Loader2 className="h-3 w-3 animate-spin" />
              Actualizando
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {STATUS_BUTTONS.map(({ id, label, icon: Icon, activeClass }) => {
            const active = item.status === id;
            const disabled = isUpdating || isClosed || active || !orderId || !itemId;
            return (
              <button
                key={id}
                type="button"
                disabled={disabled}
                onClick={() => onStatusChange(orderId, itemId, id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors min-h-[38px] ${
                  active
                    ? activeClass
                    : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:border-[var(--dash-border-strong)] hover:text-[var(--dash-text)] disabled:opacity-50"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
