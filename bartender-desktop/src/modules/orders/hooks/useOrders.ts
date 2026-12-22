import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  getOrders,
  updateOrderStatus,
  updateOrderItemStatus,
  deleteOrder,
} from "../services/orderService";
import { socketService } from "../../../services/socket";
import { useSalonUiStore } from "../../../store/salonUiStore";
import type { Order, OrderItemStatus, SelectedOrderItemRef } from "../types/order";
import {
  getOrderId,
  getOrderItemId,
  getOrderSortScore,
  getTableDisplay,
} from "../utils/orderFormatters";
import { getElapsedMinutes } from "../utils/orderTime";

export type OrderTab = "pending" | "in-progress" | "history" | "all";
export type StationFilter = "all" | "drink" | "food";

export interface TableChipOption {
  key: string;
  label: string;
}

export function useOrders(initialTab: OrderTab = "pending") {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<OrderTab>(initialTab);
  const [stationFilter, setStationFilter] = useState<StationFilter>("all");
  const [search, setSearch] = useState("");
  const [tableFilter, setTableFilter] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<SelectedOrderItemRef | null>(null);
  const [actionLoadingKey, setActionLoadingKey] = useState<string | null>(null);

  const salonMode = useSalonUiStore((s) => s.mode);
  const setSalonMode = useSalonUiStore((s) => s.setMode);
  const abortRef = useRef<AbortController | null>(null);

  const fetchOrders = useCallback(async (silent = false) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (!silent) setLoading(true);
    setError(null);

    try {
      const data = await getOrders({ signal: controller.signal });
      const list = Array.isArray(data) ? data : [];
      setOrders(list);

      setSelectedItem((prev) => {
        if (!prev) return null;
        const freshOrder = list.find((o) => getOrderId(o) === prev.orderId);
        if (!freshOrder) return null;
        const freshItem = freshOrder.items?.find(
          (i) => getOrderItemId(i) === prev.itemId
        );
        if (!freshItem) return null;
        return {
          orderId: prev.orderId,
          itemId: prev.itemId,
          order: freshOrder,
          item: freshItem,
        };
      });
    } catch (err: unknown) {
      const e = err as { name?: string; message?: string };
      if (e.name !== "AbortError" && e.name !== "CanceledError") {
        setError(e.message || "No se pudieron cargar las comandas");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    return () => abortRef.current?.abort();
  }, [fetchOrders]);

  useEffect(() => {
    const upsertOrder = (updated: Order) => {
      const targetId = getOrderId(updated);
      if (!targetId) return;

      setOrders((prev) => {
        const exists = prev.some((o) => getOrderId(o) === targetId);
        if (!exists) return [updated, ...prev];
        return prev.map((o) => (getOrderId(o) === targetId ? updated : o));
      });

      setSelectedItem((prev) => {
        if (!prev || prev.orderId !== targetId) return prev;
        const freshItem = updated.items?.find(
          (i) => getOrderItemId(i) === prev.itemId
        );
        if (!freshItem) return null;
        return {
          orderId: targetId,
          itemId: prev.itemId,
          order: updated,
          item: freshItem,
        };
      });
    };

    const onCreated = (order: Order) => {
      const id = getOrderId(order);
      if (!id) return;
      setOrders((prev) =>
        prev.some((o) => getOrderId(o) === id) ? prev : [order, ...prev]
      );
    };

    const onDeleted = (payload: Order | { _id?: string; id?: string }) => {
      const targetId = getOrderId(payload);
      if (!targetId) return;
      setOrders((prev) => prev.filter((o) => getOrderId(o) !== targetId));
      setSelectedItem((prev) => (prev?.orderId === targetId ? null : prev));
    };

    socketService.on("order:created", onCreated);
    socketService.on("order:updated", upsertOrder);
    socketService.on("order:update", upsertOrder);
    socketService.on("order:deleted", onDeleted);

    return () => {
      socketService.off("order:created", onCreated);
      socketService.off("order:updated", upsertOrder);
      socketService.off("order:update", upsertOrder);
      socketService.off("order:deleted", onDeleted);
    };
  }, []);

  const counts = useMemo(
    () => ({
      pending: orders.filter((o) => o.status === "pending").length,
      inProgress: orders.filter((o) => o.status === "in-progress").length,
      history: orders.filter(
        (o) => o.status === "completed" || o.status === "cancelled"
      ).length,
      all: orders.length,
    }),
    [orders]
  );

  const availableTables = useMemo<TableChipOption[]>(() => {
    const map = new Map<string, string>();
    orders
      .filter((o) => o.status === "pending" || o.status === "in-progress")
      .forEach((o) => {
        const display = getTableDisplay(o);
        if (!map.has(display.filterKey)) {
          map.set(display.filterKey, display.title);
        }
      });

    return Array.from(map.entries())
      .map(([key, label]) => ({ key, label }))
      .sort((a, b) => a.label.localeCompare(b.label, "es", { numeric: true }));
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const nowMs = Date.now();
    const query = search.trim().toLowerCase();

    return orders
      .filter((order) => {
        if (activeTab === "pending" && order.status !== "pending") return false;
        if (activeTab === "in-progress" && order.status !== "in-progress") return false;
        if (
          activeTab === "history" &&
          order.status !== "completed" &&
          order.status !== "cancelled"
        ) {
          return false;
        }

        if (stationFilter === "drink") {
          const hasDrink = order.items?.some((i) => i.type === "drink");
          if (!hasDrink) return false;
        }
        if (stationFilter === "food") {
          const hasFood = order.items?.some((i) => i.type === "food");
          if (!hasFood) return false;
        }

        const tableInfo = getTableDisplay(order);
        if (tableFilter && tableInfo.filterKey !== tableFilter) {
          return false;
        }

        if (query) {
          const matchTable =
            tableInfo.title.toLowerCase().includes(query) ||
            tableInfo.zoneLabel.toLowerCase().includes(query) ||
            tableInfo.shortCode.toLowerCase().includes(query);
          const matchItem = order.items?.some((i) => {
            const name =
              (typeof i.product === "object" ? i.product?.name : i.name) || "";
            return (
              name.toLowerCase().includes(query) ||
              (i.variantName || "").toLowerCase().includes(query) ||
              (i.notes || "").toLowerCase().includes(query)
            );
          });
          if (!matchTable && !matchItem) return false;
        }

        return true;
      })
      .sort((a, b) => getOrderSortScore(b, nowMs) - getOrderSortScore(a, nowMs));
  }, [orders, activeTab, stationFilter, tableFilter, search]);

  const stats = useMemo(() => {
    const nowMs = Date.now();
    const activeOrders = orders.filter(
      (o) => o.status === "pending" || o.status === "in-progress"
    );
    const liveRecentOrders = activeOrders.filter(
      (o) => getElapsedMinutes(o.createdAt, nowMs) < 24 * 60
    );
    const avgWaitMinutes =
      liveRecentOrders.length > 0
        ? Math.round(
            liveRecentOrders.reduce(
              (acc, o) => acc + getElapsedMinutes(o.createdAt, nowMs),
              0
            ) / liveRecentOrders.length
          )
        : 0;

    let barItemsCount = 0;
    let kitchenItemsCount = 0;
    let readyItemsCount = 0;

    activeOrders.forEach((order) => {
      order.items?.forEach((item) => {
        if (item.status === "ready") readyItemsCount += item.quantity || 1;
        if (item.status === "pending" || item.status === "preparing") {
          if (item.type === "drink") barItemsCount += item.quantity || 1;
          if (item.type === "food") kitchenItemsCount += item.quantity || 1;
        }
      });
    });

    const pendingOrders = activeOrders
      .filter((o) => o.status === "pending")
      .sort((a, b) => getOrderSortScore(b, nowMs) - getOrderSortScore(a, nowMs));

    return {
      totalActive: activeOrders.length,
      pendingCount: counts.pending,
      inProgressCount: counts.inProgress,
      avgWaitMinutes,
      hasLiveWaitSample: liveRecentOrders.length > 0,
      barItemsCount,
      kitchenItemsCount,
      readyItemsCount,
      nextPendingOrder: pendingOrders[0] || null,
    };
  }, [orders, counts.pending, counts.inProgress]);

  const handleOrderStatus = useCallback(
    async (orderId: string, status: Order["status"]) => {
      const key = `order:${orderId}`;
      setActionLoadingKey(key);
      try {
        const updated = await updateOrderStatus(orderId, status);
        const updatedId = getOrderId(updated) || orderId;
        setOrders((prev) =>
          prev.map((o) => (getOrderId(o) === updatedId ? updated : o))
        );
        await fetchOrders(true);
      } catch (err: unknown) {
        const e = err as Error;
        setError(e.message || "Error al actualizar la comanda");
      } finally {
        setActionLoadingKey(null);
      }
    },
    [fetchOrders]
  );

  const handleItemStatus = useCallback(
    async (
      orderId: string,
      itemId: string,
      status: Exclude<OrderItemStatus, "cancelled">
    ) => {
      const key = `item:${itemId}`;
      setActionLoadingKey(key);
      try {
        const updated = await updateOrderItemStatus(orderId, itemId, status);
        const updatedId = getOrderId(updated) || orderId;
        setOrders((prev) =>
          prev.map((o) => (getOrderId(o) === updatedId ? updated : o))
        );
        setSelectedItem((prev) => {
          if (!prev || prev.orderId !== orderId || prev.itemId !== itemId) {
            return prev;
          }
          const freshItem = updated.items?.find(
            (i) => getOrderItemId(i) === itemId
          );
          return freshItem
            ? { orderId, itemId, order: updated, item: freshItem }
            : prev;
        });
      } catch (err: unknown) {
        const e = err as Error;
        setError(e.message || "Error al actualizar el ítem");
      } finally {
        setActionLoadingKey(null);
      }
    },
    []
  );

  const handleDeleteOrder = useCallback(async (orderId: string) => {
    const key = `delete:${orderId}`;
    setActionLoadingKey(key);
    try {
      await deleteOrder(orderId);
      setOrders((prev) => prev.filter((o) => getOrderId(o) !== orderId));
      setSelectedItem((prev) => (prev?.orderId === orderId ? null : prev));
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || "Error al eliminar la comanda");
    } finally {
      setActionLoadingKey(null);
    }
  }, []);

  return {
    orders,
    filteredOrders,
    counts,
    stats,
    loading,
    error,
    clearError: () => setError(null),
    activeTab,
    setActiveTab,
    stationFilter,
    setStationFilter,
    search,
    setSearch,
    tableFilter,
    setTableFilter,
    availableTables,
    salonMode,
    setSalonMode,
    selectedItem,
    setSelectedItem,
    actionLoadingKey,
    refresh: () => fetchOrders(false),
    handleOrderStatus,
    handleItemStatus,
    handleDeleteOrder,
  };
}
