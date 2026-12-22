import { ChefHat, Layers, Wine } from "lucide-react";
import type { OrderItem, OrderItemStatus } from "../../types/order";
import { getOrderItemId, splitItemsByStation } from "../../utils/orderFormatters";
import OrderTicketItemRow from "./OrderTicketItemRow";

interface OrderStationGroupProps {
  orderId: string;
  items: OrderItem[];
  selectedItemId?: string;
  isClosedOrder: boolean;
  actionLoadingKey: string | null;
  onSelectItem: (item: OrderItem) => void;
  onQuickAdvance: (itemId: string, status: Exclude<OrderItemStatus, "cancelled">) => void;
}

export default function OrderStationGroup({
  items,
  selectedItemId,
  isClosedOrder,
  actionLoadingKey,
  onSelectItem,
  onQuickAdvance,
}: OrderStationGroupProps) {
  const { barItems, kitchenItems, menuItems } = splitItemsByStation(items);

  const sections = [
    {
      key: "bar",
      title: "Barra y coctelería",
      icon: Wine,
      toneClass: "text-[var(--dash-gold-text)]",
      list: barItems,
    },
    {
      key: "kitchen",
      title: "Cocina y platos",
      icon: ChefHat,
      toneClass: "text-[var(--dash-warning-text)]",
      list: kitchenItems,
    },
    {
      key: "menu",
      title: "Menús y combos",
      icon: Layers,
      toneClass: "text-[var(--dash-accent-text)]",
      list: menuItems,
    },
  ].filter((sec) => sec.list.length > 0);

  return (
    <div className="space-y-3">
      {sections.map(({ key, title, icon: Icon, toneClass, list }) => (
        <div key={key} className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className={`inline-flex items-center gap-1.5 ${toneClass}`}>
              <Icon className="h-3.5 w-3.5" />
              <span>{title}</span>
            </span>
            <span className="text-[var(--dash-text-muted)] dash-tabular">
              {list.length} {list.length === 1 ? "ítem" : "ítems"}
            </span>
          </div>

          <div className="space-y-1.5">
            {list.map((item, idx) => {
              const itemId = getOrderItemId(item) || `${key}-${idx}`;
              const isSelected = Boolean(selectedItemId && selectedItemId === getOrderItemId(item));
              return (
                <OrderTicketItemRow
                  key={itemId}
                  item={item}
                  isSelected={isSelected}
                  isClosedOrder={isClosedOrder}
                  isUpdating={actionLoadingKey === `item:${getOrderItemId(item)}`}
                  onSelect={() => onSelectItem(item)}
                  onQuickAdvance={(nextStatus) => {
                    const realId = getOrderItemId(item);
                    if (realId) onQuickAdvance(realId, nextStatus);
                  }}
                />
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
