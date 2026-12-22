import api from "../../../services/api";
import type { DashboardStats } from "../types/dashboard.types";

export type {
  DashboardMode,
  DashboardView,
  DashboardStats,
  TopProduct,
  SalesDataPoint,
  HourlyDataPoint,
  PeakHourPoint,
  TableStatusCount,
  TablesSummary,
  TablesByZone,
  ZoneTableStats,
  UpcomingReservation,
  InventoryCriticalItem,
  InventorySummary,
  PaymentSummary,
  DashboardTrends,
} from "../types/dashboard.types";

const CACHE_TTL = 30_000;
const cache = new Map<string, { data: DashboardStats; timestamp: number }>();

function getCacheKey(view: string, range: string): string {
  return `dashboard_${view}_${range}`;
}

function getCachedData(view: string, range: string): DashboardStats | null {
  const key = getCacheKey(view, range);
  const cached = cache.get(key);
  if (!cached) return null;

  if (Date.now() - cached.timestamp > CACHE_TTL) {
    cache.delete(key);
    return null;
  }
  return cached.data;
}

function setCachedData(view: string, range: string, data: DashboardStats): void {
  cache.set(getCacheKey(view, range), { data, timestamp: Date.now() });
}

export function clearDashboardCache(): void {
  cache.clear();
}

export const EMPTY_DASHBOARD: DashboardStats = {
  totalSales: 0,
  periodSales: 0,
  todaySales: 0,
  totalOrders: 0,
  todayOrders: 0,
  avgTicket: 0,
  reservationsToday: 0,
  avgOrderTimeMin: null,
  totalProfit: 0,
  profitMargin: null,
  completionRate: null,
  cancellationRate: null,
  peakHour: null,
  avgItemsPerOrder: null,
  trends: { salesPct: 0, ordersPct: 0, ticketPct: 0, profitPct: 0 },
  timestamp: undefined,

  topProducts: [],
  topDrinks: [],
  topFoods: [],

  versusStats: {
    radarData: [],
    headToHead: [],
  },

  salesData: [],
  hourlyData: [],
  peakHours: [],

  discountsGiven: 0,
  payments: null,

  rouletteSpins: {
    total: 0,
    accepted: 0,
    rejected: 0,
  },

  inventory: {
    totalItems: 0,
    optimalItems: 0,
    lowStock: 0,
    outOfStock: 0,
    totalCritical: 0,
    stockValue: 0,
    bySector: {
      bar: { outOfStock: 0, lowStock: 0 },
      kitchen: { outOfStock: 0, lowStock: 0 },
      general: { outOfStock: 0, lowStock: 0 },
    },
    criticalItems: [],
  },

  tables: [],
  tablesSummary: {
    available: 0,
    occupied: 0,
    reserved: 0,
    maintenance: 0,
    total: 0,
  },
  tablesByZone: {
    indoor: { available: 0, occupied: 0, reserved: 0, maintenance: 0, total: 0, capacity: 0 },
    outdoor: { available: 0, occupied: 0, reserved: 0, maintenance: 0, total: 0, capacity: 0 },
    bar: { available: 0, occupied: 0, reserved: 0, maintenance: 0, total: 0, capacity: 0 },
  },

  activeOrdersCount: 0,
  kitchenLoad: 0,
  barLoad: 0,
  kitchenPendingItems: 0,
  barPendingItems: 0,

  recentReservations: [],
  revenueByCategory: [],
};

function normalizeDashboard(raw: Partial<DashboardStats> & { kpis?: Partial<DashboardStats> }): DashboardStats {
  const kpis = raw?.kpis ?? {};
  const rawInv = raw?.inventory ?? EMPTY_DASHBOARD.inventory;

  return {
    ...EMPTY_DASHBOARD,
    ...raw,
    totalSales: raw?.totalSales ?? kpis.totalSales ?? 0,
    periodSales: raw?.periodSales ?? kpis.periodSales ?? raw?.totalSales ?? 0,
    todaySales: raw?.todaySales ?? kpis.todaySales ?? 0,
    totalOrders: raw?.totalOrders ?? kpis.totalOrders ?? 0,
    todayOrders: raw?.todayOrders ?? kpis.todayOrders ?? 0,
    avgTicket: raw?.avgTicket ?? kpis.avgTicket ?? 0,
    reservationsToday: raw?.reservationsToday ?? kpis.reservationsToday ?? 0,
    avgOrderTimeMin: raw?.avgOrderTimeMin ?? kpis.avgOrderTimeMin ?? null,
    totalProfit: raw?.totalProfit ?? kpis.totalProfit,
    profitMargin: raw?.profitMargin ?? kpis.profitMargin ?? null,
    completionRate: raw?.completionRate ?? kpis.completionRate ?? null,
    cancellationRate: raw?.cancellationRate ?? kpis.cancellationRate ?? null,
    peakHour: raw?.peakHour ?? kpis.peakHour ?? null,
    avgItemsPerOrder: raw?.avgItemsPerOrder ?? kpis.avgItemsPerOrder ?? null,
    trends: {
      ...EMPTY_DASHBOARD.trends,
      ...(kpis.trends ?? {}),
      ...(raw?.trends ?? {}),
    },
    topProducts: Array.isArray(raw?.topProducts) ? raw.topProducts : [],
    topDrinks: Array.isArray(raw?.topDrinks) ? raw.topDrinks : [],
    topFoods: Array.isArray(raw?.topFoods) ? raw.topFoods : [],
    salesData: Array.isArray(raw?.salesData) ? raw.salesData : [],
    hourlyData: Array.isArray(raw?.hourlyData) ? raw.hourlyData : [],
    peakHours: Array.isArray(raw?.peakHours) ? raw.peakHours : [],
    tables: Array.isArray(raw?.tables) ? raw.tables : [],
    tablesSummary: {
      ...EMPTY_DASHBOARD.tablesSummary,
      ...(raw?.tablesSummary ?? {}),
    },
    tablesByZone: {
      indoor: {
        ...EMPTY_DASHBOARD.tablesByZone.indoor,
        ...(raw?.tablesByZone?.indoor ?? {}),
      },
      outdoor: {
        ...EMPTY_DASHBOARD.tablesByZone.outdoor,
        ...(raw?.tablesByZone?.outdoor ?? {}),
      },
      bar: {
        ...EMPTY_DASHBOARD.tablesByZone.bar,
        ...(raw?.tablesByZone?.bar ?? {}),
      },
    },
    recentReservations: Array.isArray(raw?.recentReservations) ? raw.recentReservations : [],
    revenueByCategory: Array.isArray(raw?.revenueByCategory) ? raw.revenueByCategory : [],
    payments: raw?.payments ?? null,
    inventory: {
      ...EMPTY_DASHBOARD.inventory,
      ...rawInv,
      bySector: {
        ...EMPTY_DASHBOARD.inventory.bySector,
        ...(rawInv?.bySector ?? {}),
      },
      criticalItems: Array.isArray(rawInv?.criticalItems) ? rawInv.criticalItems : [],
    },
    rouletteSpins: {
      ...EMPTY_DASHBOARD.rouletteSpins,
      ...(raw?.rouletteSpins ?? {}),
    },
    versusStats: {
      radarData: Array.isArray(raw?.versusStats?.radarData) ? raw.versusStats.radarData : [],
      headToHead: Array.isArray(raw?.versusStats?.headToHead) ? raw.versusStats.headToHead : [],
    },
    timestamp: raw?.timestamp,
  };
}

function parseAxiosError(error: unknown): Error {
  const err = error as {
    response?: { status?: number; data?: { message?: string } | string };
    message?: string;
  };
  const status = err?.response?.status;
  const data = err?.response?.data;

  if (!err?.response) {
    return new Error("No se pudo conectar con el servidor del panel");
  }
  if (status === 401) return new Error("Sesión expirada. Volvé a iniciar sesión.");
  if (status === 403) return new Error("No tenés permisos para consultar estas métricas.");
  if (status === 404) return new Error("Endpoint de dashboard no disponible.");
  if (typeof data === "string") return new Error(data);
  if (data && typeof data === "object" && data.message) return new Error(data.message);
  if (status && status >= 500) return new Error("Error interno del servidor al calcular métricas.");
  return new Error(err?.message || "Ocurrió un error inesperado al cargar el panel");
}

export async function fetchDashboard(
  signal?: AbortSignal,
  view: string = "operation",
  range: string = "7",
  forceRefresh: boolean = false
): Promise<DashboardStats> {
  try {
    if (!forceRefresh) {
      const cached = getCachedData(view, range);
      if (cached) return cached;
    }

    const response = await api.get("/dashboard", {
      signal,
      params: { view, range },
    });

    if (!response?.data) {
      return EMPTY_DASHBOARD;
    }

    const normalized = normalizeDashboard(response.data);
    setCachedData(view, range, normalized);
    return normalized;
  } catch (error: unknown) {
    const err = error as { name?: string };
    if (err?.name === "AbortError" || err?.name === "CanceledError") {
      throw error;
    }
    if (!forceRefresh) {
      const cached = getCachedData(view, range);
      if (cached) return cached;
    }
    throw parseAxiosError(error);
  }
}
