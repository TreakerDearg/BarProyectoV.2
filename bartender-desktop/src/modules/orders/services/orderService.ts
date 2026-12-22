import api from "../../../services/api";
import type { Order } from "../types/order";

/* ==============================
   TYPES
============================== */
export type DiscountType = "PERCENT" | "FLAT";

export interface ApplyDiscountPayload {
  orderId: string;
  type: DiscountType;
  value: number;
  items?: string[];
  reason: string;
  note?: string;
}

interface ApiErrorLike {
  response?: { data?: { message?: string; error?: string } };
  message?: string;
}

interface WindowWithSocket extends Window {
  socket?: { emit: (event: string, payload: unknown) => void };
}

const emitClientSocket = (event: string, payload: unknown) => {
  if (typeof window !== "undefined") {
    const win = window as WindowWithSocket;
    win.socket?.emit(event, payload);
  }
};

/* ==============================
   ERROR HANDLER
============================== */
const extractError = (error: unknown): string => {
  const err = error as ApiErrorLike;
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    "Unexpected error"
  );
};

/* ==============================
   GET ORDERS
============================== */
export const getOrders = async (params?: {
  status?: Order["status"];
  table?: string;
  sessionId?: string;
  sessionStatus?: "open" | "closed";
  signal?: AbortSignal;
}): Promise<Order[]> => {
  try {
    const { signal, ...queryParams } = params || {};
    const { data } = await api.get("/orders", { 
      params: queryParams,
      signal 
    });
    return Array.isArray(data) ? data : [];
  } catch (error) {
    throw new Error(extractError(error));
  }
};

/* ==============================
   GET ORDER BY ID
============================== */
export const getOrderById = async (id: string): Promise<Order> => {
  if (!id) throw new Error("Order ID is required");

  try {
    const { data } = await api.get(`/orders/${id}`);
    return data;
  } catch (error) {
    throw new Error(extractError(error));
  }
};

/* ==============================
   CREATE ORDER (SNAPSHOT SAFE)
============================== */
export const createOrder = async (order: {
  table: string;
  sessionId: string;
  items: {
    product?: string;
    menu?: string;
    quantity: number;
    price?: number;
    notes?: string;
    variantId?: string;
    variantName?: string;
    recipeId?: string;
  }[];
  notes?: string;
}): Promise<Order> => {
  if (!order.table) throw new Error("Table is required");
  if (!order.sessionId) throw new Error("SessionId is required");

  if (!Array.isArray(order.items) || order.items.length === 0) {
    throw new Error("Order must have items");
  }

  const cleanItems = order.items
    .filter(i => (i.product || i.menu) && i.quantity > 0)
    .map(i => ({
      product:     i.product ? String(i.product) : undefined,
      menu:        i.menu    ? String(i.menu)    : undefined,
      quantity:    Number(i.quantity),
      price:       i.price   ? Number(i.price)   : undefined,
      notes:       i.notes?.trim() || undefined,
      variantId:   i.variantId || undefined,
      variantName: i.variantName || undefined,
      recipeId:    i.recipeId || undefined,
    }));

  if (cleanItems.length === 0) {
    throw new Error("Invalid items");
  }

  const payload = {
    table: String(order.table),
    sessionId: String(order.sessionId),
    items: cleanItems,
    notes: order.notes?.trim() ?? "",
  };



  const { data } = await api.post("/orders", payload);

  // Emitir evento para actualizar la mesa en tiempo real
  emitClientSocket("order:created", data);

  return data;
};
/* ==============================
   UPDATE ORDER STATUS
============================== */
export const updateOrderStatus = async (
  id: string,
  status: Order["status"]
): Promise<Order> => {
  if (!id) throw new Error("Order ID is required");

  try {
    const { data } = await api.patch(`/orders/${id}/status`, {
      status,
    });

    // Emitir evento para actualizar la mesa en tiempo real
    emitClientSocket("order:update", data);

    return data;
  } catch (error) {
    throw new Error(extractError(error));
  }
};

/* ==============================
   UPDATE ITEM STATUS
============================== */
export const updateOrderItemStatus = async (
  orderId: string,
  itemId: string,
  status: "pending" | "preparing" | "ready" | "served"
): Promise<Order> => {

  if (!orderId || !itemId) {
    throw new Error("orderId and itemId are required");
  }

  try {
    const { data } = await api.patch(
      `/orders/${orderId}/item/${itemId}/status`,
      { status }
    );

    // Emitir evento para actualizar la mesa en tiempo real
    emitClientSocket("order:update", data);

    return data;

  } catch (error) {
    throw new Error(extractError(error));
  }
};

/* ==============================
   APPLY DISCOUNT
============================== */
export const applyDiscount = async (
  payload: ApplyDiscountPayload
): Promise<Order> => {

  const { orderId, ...body } = payload;

  if (!orderId) throw new Error("orderId is required");
  if (!body.value || body.value <= 0) {
    throw new Error("Invalid discount value");
  }

  try {
    const { data } = await api.post(
      `/orders/${orderId}/discount`,
      body
    );

    return data;

  } catch (error: unknown) {
    throw new Error(extractError(error));
  }
};

/* ==============================
   DELETE ORDER
============================== */
export const deleteOrder = async (id: string): Promise<void> => {
  if (!id) throw new Error("Order ID is required");

  try {
    await api.delete(`/orders/${id}`);
  } catch (error) {
    throw new Error(extractError(error));
  }
};

/* ==============================
   UPDATE ORDER ITEMS
============================== */
export const updateOrderItems = async (
  orderId: string,
  items: {
    _id?: string;
    product?: string;
    menu?: string;
    quantity: number;
    price?: number;
    status?: string;
    notes?: string;
  }[]
): Promise<Order> => {
  if (!orderId) throw new Error("Order ID is required");
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Order must have items");
  }

  try {
    const { data } = await api.patch(`/orders/${orderId}/items`, {
      items,
    });

    // Emitir evento para actualizar la mesa en tiempo real
    emitClientSocket("order:update", data);

    return data;
  } catch (error) {
    throw new Error(extractError(error));
  }
};