import type { Product } from "../../../types/product";

export type OrderStatus = "pending" | "in-progress" | "completed" | "cancelled";
export type OrderItemStatus = "pending" | "preparing" | "ready" | "served" | "cancelled";
export type OrderItemStation = "drink" | "food" | "menu";
export type TableLocation = "indoor" | "outdoor" | "bar";

export interface OrderTableRef {
  _id: string;
  number: number | null;
  status?: string;
  location?: TableLocation | string;
  capacity?: number;
}

export interface OrderProductRef {
  _id: string;
  name: string;
  type?: "drink" | "food";
  price?: number;
}

export interface OrderItem {
  _id?: string;
  id?: string;
  product?: Product | OrderProductRef | string;
  productId?: string | null;
  menu?: string;
  menuId?: string | null;
  recipeId?: string;
  variantId?: string;
  variantName?: string;
  isReward?: boolean;
  rewardCode?: string;
  name?: string;
  quantity: number;
  price: number;
  type: OrderItemStation;
  status: OrderItemStatus;
  startedAt?: string | null;
  readyAt?: string | null;
  notes?: string;
  menuItems?: string[];
}

export interface OrderDiscountEntry {
  _id?: string;
  type: "PERCENT" | "FLAT" | "2X1" | "CUSTOM";
  value: number;
  amount: number;
  reason: string;
  note?: string;
  promotionId?: string | null;
  promotionName?: string;
}

export interface Order {
  _id?: string;
  id?: string;
  table: OrderTableRef | string | null;
  tableId?: string | null;
  items: OrderItem[];
  status: OrderStatus;
  priority?: "low" | "normal" | "high";
  subtotal?: number;
  discountTotal?: number;
  discounts?: OrderDiscountEntry[];
  total: number;
  sessionId?: string;
  sessionStatus?: "open" | "closed";
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
  closedAt?: string | null;
}

export interface SelectedOrderItemRef {
  orderId: string;
  itemId: string;
  order: Order;
  item: OrderItem;
}
