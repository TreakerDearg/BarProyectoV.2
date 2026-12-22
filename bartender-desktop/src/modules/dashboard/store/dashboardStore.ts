import { create } from "zustand";
import type { DashboardStats, UpcomingReservation } from "../types/dashboard.types";
import { formatTime } from "../utils/formatters";

export interface LiveActivityItem {
  id: string;
  title: string;
  desc: string;
  time: string;
  type: "reservation" | "order" | "discount" | "inventory" | "system";
}

export interface DashboardAlert {
  id: string;
  type: string;
  message: string;
  severity: "low" | "medium" | "high";
  timestamp: string;
}

type DashboardState = {
  data: DashboardStats | null;
  loading: boolean;
  error: string | null;
  lastSync: string | null;
  socketConnected: boolean;
  liveActivities: LiveActivityItem[];
  alerts: DashboardAlert[];

  setData: (data: DashboardStats) => void;
  setLoading: (v: boolean) => void;
  setError: (error: string | null) => void;
  setLastSync: (iso: string) => void;
  setSocketConnected: (v: boolean) => void;
  updateKpis: (kpis: Partial<DashboardStats>) => void;
  patchInventory: (patch: Partial<DashboardStats["inventory"]>) => void;
  patchMetrics: (metrics: {
    activeOrdersCount?: number;
    kitchenLoad?: number;
    barLoad?: number;
  }) => void;
  addActivity: (item: Omit<LiveActivityItem, "id">) => void;
  setActivitiesFromReservations: (reservations: UpcomingReservation[]) => void;
  pushAlert: (alert: Omit<DashboardAlert, "id">) => void;
  dismissAlert: (id: string) => void;
};

const MAX_ACTIVITIES = 8;
const MAX_ALERTS = 5;

export const useDashboardStore = create<DashboardState>((set) => ({
  data: null,
  loading: false,
  error: null,
  lastSync: null,
  socketConnected: false,
  liveActivities: [],
  alerts: [],

  setData: (data) =>
    set({
      data,
      error: null,
      lastSync: data.timestamp ?? new Date().toISOString(),
    }),

  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  setLastSync: (iso) => set({ lastSync: iso }),
  setSocketConnected: (socketConnected) => set({ socketConnected }),

  updateKpis: (kpis) =>
    set((state) => ({
      data: state.data ? { ...state.data, ...kpis } : null,
      lastSync: new Date().toISOString(),
    })),

  patchInventory: (patch) =>
    set((state) => ({
      data: state.data
        ? {
            ...state.data,
            inventory: { ...state.data.inventory, ...patch },
          }
        : null,
      lastSync: new Date().toISOString(),
    })),

  patchMetrics: (metrics) =>
    set((state) => ({
      data: state.data ? { ...state.data, ...metrics } : null,
      lastSync: new Date().toISOString(),
    })),

  addActivity: (item) =>
    set((state) => ({
      liveActivities: [
        { ...item, id: `${item.type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
        ...state.liveActivities,
      ].slice(0, MAX_ACTIVITIES),
    })),

  setActivitiesFromReservations: (reservations) => {
    const list = Array.isArray(reservations) ? reservations : [];
    const items: LiveActivityItem[] = list.map((res, i) => ({
      id: `res-${res.id ?? i}-${res.startTime}`,
      title: res.isVIP ? "Reserva VIP" : "Reserva",
      desc: `${res.name || "Cliente"} · ${res.partySize ?? "?"} personas${res.tableNumber ? ` · Mesa ${res.tableNumber}` : ""}`,
      time: formatTime(res.startTime),
      type: "reservation",
    }));
    set({ liveActivities: items });
  },

  pushAlert: (alert) =>
    set((state) => {
      const deduped = state.alerts.filter(
        (existing) => !(existing.type === alert.type && existing.message === alert.message)
      );
      return {
        alerts: [
          { ...alert, id: `${alert.type}-${Date.now()}` },
          ...deduped,
        ].slice(0, MAX_ALERTS),
      };
    }),

  dismissAlert: (id) =>
    set((state) => ({
      alerts: state.alerts.filter((a) => a.id !== id),
    })),
}));
