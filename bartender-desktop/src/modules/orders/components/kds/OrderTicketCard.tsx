import { MessageSquare, Tag } from "lucide-react";
import type { Order, OrderItem, OrderItemStatus } from "../../types/order";
import { getOrderId } from "../../utils/orderFormatters";
import { formatElapsedDuration } from "../../utils/orderTime";
import OrderTicketHeader from "./OrderTicketHeader";
import OrderStationGroup from "./OrderStationGroup";
import OrderTicketActions from "./OrderTicketActions";

interface OrderTicketCardProps {
  order: Order;
  selectedOrderId?: string;
  selectedItemId?: string;
  actionLoadingKey: string | null;
  onSelectItem: (order: Order, item: OrderItem) => void;
  onOrderStatusChange: (orderId: string, status: Order["status"]) => void;
  onItemStatusChange: (
    orderId: string,
    itemId: string,
    status: Exclude<OrderItemStatus, "cancelled">
  ) => void;
  onEditOrder: (order: Order) => void;
  onDeleteOrder: (orderId: string) => void;
  onApplyDiscount?: (order: Order) => void;
}

export default function OrderTicketCard({
  order,
  selectedOrderId,
  selectedItemId,
  actionLoadingKey,
  onSelectItem,
  onOrderStatusChange,
  onItemStatusChange,
  onEditOrder,
  onDeleteOrder,
  onApplyDiscount,
}: OrderTicketCardProps) {
  const orderId = getOrderId(order);
  const items = order.items || [];
  const isClosed = order.status === "completed" || order.status === "cancelled";
  const readyCount = items.filter(
    (i) => i.status === "ready" || i.status === "served"
  ).length;
  const elapsed = formatElapsedDuration(order.createdAt);
  const isFocusedOrder = Boolean(selectedOrderId && selectedOrderId === orderId);
  const isCritical = !isClosed && !elapsed.isStale && elapsed.urgency === "critical";

  const borderClass = isFocusedOrder
    ? "border-[var(--dash-accent)]"
    : isCritical
      ? "border-[var(--dash-danger-border)]"
      : "border-[var(--dash-border)]";

  return (
    <article
      className={`dash-panel flex flex-col justify-between gap-4 p-4 sm:p-5 transition-colors ${borderClass}`}
    >
      <div className="space-y-3.5">
        <OrderTicketHeader
          order={order}
          readyCount={readyCount}
          totalCount={items.length}
        />

        {order.notes && (
          <div className="flex items-start gap-2 rounded-lg border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] px-3 py-2 text-xs text-[var(--dash-gold-text)]">
            <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span className="leading-snug">{order.notes}</span>
          </div>
        )}

        <OrderStationGroup
          orderId={orderId}
          items={items}
          selectedItemId={isFocusedOrder ? selectedItemId : undefined}
          isClosedOrder={isClosed}
          actionLoadingKey={actionLoadingKey}
          onSelectItem={(item) => onSelectItem(order, item)}
          onQuickAdvance={(itemId, status) =>
            onItemStatusChange(orderId, itemId, status)
          }
        />

        {(order.discountTotal ?? 0) > 0 && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] px-3 py-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--dash-success-text)] truncate">
              <Tag className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {order.discounts?.[0]?.promotionName ||
                  (order.discounts && order.discounts.length > 1
                    ? `${order.discounts.length} descuentos aplicados`
                    : "Descuento aplicado")}
              </span>
            </span>
            <span className="font-bold text-[var(--dash-success-text)] dash-tabular shrink-0">
              -${Number(order.discountTotal || 0).toLocaleString("es-AR")}
            </span>
          </div>
        )}
      </div>

      <OrderTicketActions
        order={order}
        isLoading={
          actionLoadingKey === `order:${orderId}` ||
          actionLoadingKey === `delete:${orderId}`
        }
        onStatusChange={onOrderStatusChange}
        onEdit={onEditOrder}
        onDelete={onDeleteOrder}
        onApplyDiscount={onApplyDiscount}
      />
    </article>
  );
}
