import { useCallback, useEffect, useRef } from "react";
import { clearDashboardCache, fetchDashboard } from "../services/dashboardService";
import { useDashboardStore } from "../store/dashboardStore";
import type { DashboardStats } from "../types/dashboard.types";
import {
  socketService,
  connectSalonSockets,
  getMainSocket,
} from "../../../services/socket";
import { getDashboardPermissions, filterDashboardData } from "../../../utils/permissions";
import { formatTime } from "../utils/formatters";

const POLL_MS = 60_000;
const ORDER_REFRESH_DEBOUNCE_MS = 2_500;

export function useDashboard(view: string = "operation", range: string = "7") {
  const {
    setData,
    setLoading,
    setError,
    setLastSync,
    setSocketConnected,
    updateKpis,
    patchMetrics,
    patchInventory,
    addActivity,
    setActivitiesFromReservations,
    pushAlert,
  } = useDashboardStore();

  const abortRef = useRef<AbortController | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const orderRefreshRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(
    async (opts?: { silent?: boolean; forceRefresh?: boolean }) => {
      try {
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;

        if (!opts?.silent) setLoading(true);
        setError(null);

        if (opts?.forceRefresh) {
          clearDashboardCache();
        }

        const raw = await fetchDashboard(controller.signal, view, range, opts?.forceRefresh);
        const permissions = getDashboardPermissions();
        const filtered = filterDashboardData(raw, permissions) as DashboardStats;

        setData(filtered);
        setActivitiesFromReservations(filtered.recentReservations ?? []);
        setLastSync(filtered.timestamp ?? new Date().toISOString());
      } catch (err: unknown) {
        const e = err as { name?: string; message?: string };
        if (e?.name === "AbortError" || e?.name === "CanceledError") return;
        setError(e?.message ?? "No se pudo cargar el panel");
      } finally {
        if (!opts?.silent) setLoading(false);
      }
    },
    [view, range, setData, setLoading, setError, setLastSync, setActivitiesFromReservations]
  );

  const scheduleRefresh = useCallback(() => {
    if (orderRefreshRef.current) clearTimeout(orderRefreshRef.current);
    orderRefreshRef.current = setTimeout(() => {
      clearDashboardCache();
      load({ silent: true });
    }, ORDER_REFRESH_DEBOUNCE_MS);
  }, [load]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const token = localStorage.getItem("token") || undefined;
    connectSalonSockets(token);

    const main = getMainSocket();
    const trackingSocket = socketService.getSocket();

    const syncConnection = () => {
      setSocketConnected(Boolean(socketService.isConnected() || main?.connected));
    };

    const onConnect = () => syncConnection();
    const onDisconnect = () => syncConnection();

    trackingSocket?.on("connect", onConnect);
    trackingSocket?.on("disconnect", onDisconnect);
    main?.on("connect", onConnect);
    main?.on("disconnect", onDisconnect);
    syncConnection();

    const onKpiUpdate = (payload: { kpis?: Partial<DashboardStats> }) => {
      if (!payload?.kpis) return;
      const permissions = getDashboardPermissions();
      const filtered = filterDashboardData(payload.kpis, permissions);
      updateKpis(filtered);
    };

    const onMetricsUpdate = (payload: {
      metrics?: {
        activeOrdersCount?: number;
        kitchenLoad?: number;
        barLoad?: number;
      };
    }) => {
      if (payload?.metrics) patchMetrics(payload.metrics);
    };

    const onActivityNew = (payload: {
      activityType?: string;
      description?: string;
      userName?: string;
      timestamp?: string;
      message?: string;
      type?: string;
    }) => {
      addActivity({
        title: payload.activityType ?? payload.type ?? "Actividad",
        desc: payload.description ?? payload.message ?? payload.userName ?? "Evento del sistema",
        time: formatTime(payload.timestamp ?? new Date().toISOString()),
        type: "system",
      });
    };

    const onDiscountApplied = (payload: {
      amount?: number;
      reason?: string;
      table?: string;
      timestamp?: string;
    }) => {
      addActivity({
        title: "Descuento aplicado",
        desc: `${payload.reason ?? "Promoción"} · $${payload.amount ?? 0}${payload.table ? ` · Mesa ${payload.table}` : ""}`,
        time: payload.timestamp ? formatTime(payload.timestamp) : "Ahora",
        type: "discount",
      });
      if (view === "analytics") {
        scheduleRefresh();
      }
    };

    const onAlert = (payload: {
      type?: string;
      message?: string;
      severity?: "low" | "medium" | "high";
      timestamp?: string;
      data?: Partial<DashboardStats["inventory"]>;
    }) => {
      pushAlert({
        type: payload.type ?? "system",
        message: payload.message ?? "Nueva alerta",
        severity: payload.severity ?? "medium",
        timestamp: payload.timestamp ?? new Date().toISOString(),
      });

      if (payload.type === "inventory") {
        if (payload.data) patchInventory(payload.data);
        if (view === "inventory" || view === "operation") scheduleRefresh();
      }
    };

    const onOrderEvent = () => scheduleRefresh();
    const onInventoryEvent = () => {
      if (view === "inventory" || view === "operation") scheduleRefresh();
    };
    const onTableOrResEvent = () => {
      if (view === "operation") scheduleRefresh();
    };
    const onPricingUpdate = () => {
      if (view === "operation" || view === "analytics") scheduleRefresh();
    };

    socketService.on("kpi:update", onKpiUpdate);
    socketService.on("metrics:update", onMetricsUpdate);
    socketService.on("activity:new", onActivityNew);
    socketService.on("discount:applied", onDiscountApplied);
    socketService.on("alert:create", onAlert);
    socketService.on("inventory:stock_changed", onInventoryEvent);
    socketService.on("inventory:updated", onInventoryEvent);

    main?.on("order:created", onOrderEvent);
    main?.on("order:updated", onOrderEvent);
    main?.on("order:deleted", onOrderEvent);
    main?.on("table:update", onTableOrResEvent);
    main?.on("table:updated", onTableOrResEvent);
    main?.on("reservation:created", onTableOrResEvent);
    main?.on("reservation:updated", onTableOrResEvent);
    main?.on("pricing:multiplier_updated", onPricingUpdate);

    intervalRef.current = setInterval(() => load({ silent: true }), POLL_MS);

    return () => {
      abortRef.current?.abort();
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (orderRefreshRef.current) clearTimeout(orderRefreshRef.current);

      trackingSocket?.off("connect", onConnect);
      trackingSocket?.off("disconnect", onDisconnect);
      main?.off("connect", onConnect);
      main?.off("disconnect", onDisconnect);

      socketService.off("kpi:update", onKpiUpdate);
      socketService.off("metrics:update", onMetricsUpdate);
      socketService.off("activity:new", onActivityNew);
      socketService.off("discount:applied", onDiscountApplied);
      socketService.off("alert:create", onAlert);
      socketService.off("inventory:stock_changed", onInventoryEvent);
      socketService.off("inventory:updated", onInventoryEvent);

      main?.off("order:created", onOrderEvent);
      main?.off("order:updated", onOrderEvent);
      main?.off("order:deleted", onOrderEvent);
      main?.off("table:update", onTableOrResEvent);
      main?.off("table:updated", onTableOrResEvent);
      main?.off("reservation:created", onTableOrResEvent);
      main?.off("reservation:updated", onTableOrResEvent);
      main?.off("pricing:multiplier_updated", onPricingUpdate);
    };
  }, [
    view,
    load,
    updateKpis,
    patchMetrics,
    patchInventory,
    addActivity,
    pushAlert,
    scheduleRefresh,
    setSocketConnected,
  ]);

  const store = useDashboardStore();
  return { ...store, reload: load };
}
