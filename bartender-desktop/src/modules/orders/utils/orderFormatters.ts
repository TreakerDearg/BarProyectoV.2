import type { Order, OrderItem, OrderItemStatus } from "../types/order";
import { getElapsedMinutes } from "./orderTime";

const LOCATION_LABELS: Record<string, string> = {
  indoor: "Salón",
  outdoor: "Terraza",
  bar: "Barra",
};

export interface TableDisplayInfo {
  shortCode: string;
  title: string;
  zoneLabel: string;
  tableNumber: number | null;
  filterKey: string;
}

export function getOrderId(order: Pick<Order, "_id" | "id">): string {
  return order._id || order.id || "";
}

export function getOrderItemId(item: Pick<OrderItem, "_id" | "id">): string {
  return item._id || item.id || "";
}

export function getItemProductId(item: OrderItem): string | undefined {
  if (item.product && typeof item.product === "object") {
    return item.product._id;
  }
  if (typeof item.product === "string" && item.product) {
    return item.product;
  }
  return item.productId || undefined;
}

export function getItemDisplayName(item: OrderItem): string {
  const raw =
    (item.product && typeof item.product === "object" ? item.product.name : undefined) ||
    item.name ||
    "Producto sin nombre";
  return formatNaturalTitle(raw);
}

export function formatNaturalTitle(value?: string): string {
  if (!value) return "";
  const trimmed = value.trim();
  if (!trimmed) return "";
  const isAllLower = trimmed === trimmed.toLowerCase();
  if (!isAllLower) return trimmed;
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

export function getTableDisplay(order: Order): TableDisplayInfo {
  const tableObj = order.table && typeof order.table === "object" ? order.table : null;
  const orderId = getOrderId(order);
  const rawId =
    tableObj?._id ||
    (typeof order.table === "string" ? order.table : order.tableId) ||
    orderId;

  if (tableObj && tableObj.number !== null && tableObj.number !== undefined) {
    const padded = String(tableObj.number).padStart(2, "0");
    const zoneLabel = LOCATION_LABELS[tableObj.location || "indoor"] || "Salón";
    return {
      shortCode: tableObj.location === "bar" ? `B${padded}` : `M${padded}`,
      title: tableObj.location === "bar" ? `Barra ${padded}` : `Mesa ${padded}`,
      zoneLabel,
      tableNumber: tableObj.number,
      filterKey: String(tableObj.number),
    };
  }

  if (order.sessionId?.startsWith("bar-")) {
    return {
      shortCode: "BAR",
      title: "Retiro en Barra",
      zoneLabel: "Barra",
      tableNumber: null,
      filterKey: "bar",
    };
  }

  const tail = (orderId || rawId || "0000").slice(-4).toUpperCase();
  return {
    shortCode: `#${tail}`,
    title: `Comanda #${tail}`,
    zoneLabel: "Servicio",
    tableNumber: null,
    filterKey: tail,
  };
}

export function getOrderStationSummary(order: Order): "bar" | "kitchen" | "mixed" {
  const items = order.items || [];
  const hasDrink = items.some((i) => i.type === "drink");
  const hasFood = items.some((i) => i.type === "food");
  if (hasDrink && hasFood) return "mixed";
  if (hasFood) return "kitchen";
  return "bar";
}

export function splitItemsByStation(items: OrderItem[]) {
  return {
    barItems: items.filter((i) => i.type === "drink"),
    kitchenItems: items.filter((i) => i.type === "food"),
    menuItems: items.filter((i) => i.type === "menu"),
  };
}

export function getOrderSortScore(order: Order, nowMs = Date.now()): number {
  const mins = getElapsedMinutes(order.createdAt, nowMs);
  if (order.priority === "high") return 10_000 - mins;
  if (mins >= 24 * 60) return -mins; // Stale test/old orders sink below live orders
  if (mins >= 15) return 5_000 + mins;
  if (mins >= 8) return 2_000 + mins;
  return mins;
}

export const ITEM_STATUS_LABELS: Record<OrderItemStatus, string> = {
  pending: "Pendiente",
  preparing: "Preparando",
  ready: "Listo",
  served: "Servido",
  cancelled: "Cancelado",
};

export function getNextQuickStatus(status: OrderItemStatus): {
  next: "preparing" | "ready" | "served";
  label: string;
} | null {
  if (status === "pending") return { next: "preparing", label: "Iniciar" };
  if (status === "preparing") return { next: "ready", label: "Listo" };
  if (status === "ready") return { next: "served", label: "Servir" };
  return null;
}

export function getOrderStatusLabel(status: Order["status"]): string {
  switch (status) {
    case "pending":
      return "Pendiente";
    case "in-progress":
      return "En preparación";
    case "completed":
      return "Entregada";
    case "cancelled":
      return "Cancelada";
    default:
      return status;
  }
}
