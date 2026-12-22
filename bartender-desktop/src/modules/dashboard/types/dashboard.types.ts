export type DashboardMode = "simple" | "medium" | "advanced";
export type DashboardView = "operation" | "analytics" | "inventory";

export interface TopProduct {
  name: string;
  qty: number;
  revenue: number;
  type: "drink" | "food";
  category?: string;
  drinkStyle?: string;
}

export interface SalesDataPoint {
  date: string;
  orders: number;
  total: number;
}

export interface HourlyDataPoint {
  time: string;
  sales: number;
  discounts: number;
}

export interface PeakHourPoint {
  hour: string;
  count: number;
}

export interface TableStatusCount {
  _id: "available" | "occupied" | "reserved" | "maintenance" | string;
  count: number;
}

export interface TablesSummary {
  available: number;
  occupied: number;
  reserved: number;
  maintenance: number;
  total: number;
}

export interface ZoneTableStats extends TablesSummary {
  capacity: number;
}

export interface TablesByZone {
  indoor: ZoneTableStats;
  outdoor: ZoneTableStats;
  bar: ZoneTableStats;
}

export interface UpcomingReservation {
  id?: string;
  name: string;
  partySize: number;
  startTime: string;
  status: string;
  isVIP?: boolean;
  tableNumber?: number | null;
  dietaryCount?: number;
  source?: "web" | "app" | "admin" | string;
  deposit?: number;
}

export interface InventoryCriticalItem {
  _id: string;
  name: string;
  stock: number;
  minStock: number;
  unit?: string;
  sector?: "bar" | "kitchen" | "general";
  location?: "bar" | "kitchen" | "storage";
  cost?: number;
  severity?: "out" | "low";
}

export interface InventorySectorBreakdown {
  outOfStock: number;
  lowStock: number;
}

export interface InventorySummary {
  totalItems: number;
  optimalItems: number;
  outOfStock: number;
  lowStock: number;
  totalCritical: number;
  stockValue: number;
  bySector: {
    bar: InventorySectorBreakdown;
    kitchen: InventorySectorBreakdown;
    general: InventorySectorBreakdown;
  };
  criticalItems: InventoryCriticalItem[];
}

export interface PaymentSummary {
  totalPayments: number;
  totalAmount: number;
  totalDiscounts: number;
  cashPayments: number;
  transferPayments: number;
  cardPayments: number;
  qrPayments: number;
  cashAmount: number;
  transferAmount: number;
  cardAmount: number;
  qrAmount: number;
  walletAmount: number;
  avgPaymentPerTable: number;
  topTables: Array<{
    tableId: string;
    tableNumber: number | string;
    revenue: number;
  }>;
}

export interface VersusHeadToHeadItem {
  rank: number;
  name: string;
  type: string;
  category: string;
  sold: number;
  revenue: number;
  profit: string | number;
  margin?: string;
  perf: number;
}

export interface VersusRadarPoint {
  subject: string;
  A: number;
  B: number;
  fullMark: number;
}

export interface DashboardTrends {
  salesPct: number;
  ordersPct: number;
  ticketPct: number;
  profitPct?: number;
}

export interface DashboardStats {
  totalSales: number;
  periodSales: number;
  todaySales: number;
  totalOrders: number;
  todayOrders: number;
  avgTicket: number;
  reservationsToday: number;
  avgOrderTimeMin: number | null;
  totalProfit?: number;
  profitMargin?: number | null;
  completionRate?: number | null;
  cancellationRate?: number | null;
  peakHour?: string | null;
  avgItemsPerOrder?: number | null;
  trends?: DashboardTrends;
  timestamp?: string;

  topProducts: TopProduct[];
  topDrinks: TopProduct[];
  topFoods: TopProduct[];

  versusStats: {
    radarData: VersusRadarPoint[];
    headToHead: VersusHeadToHeadItem[];
  };

  salesData: SalesDataPoint[];
  hourlyData: HourlyDataPoint[];
  peakHours: PeakHourPoint[];

  discountsGiven: number;
  payments: PaymentSummary | null;

  rouletteSpins: {
    total: number;
    accepted: number;
    rejected: number;
  };

  inventory: InventorySummary;
  tables: TableStatusCount[];
  tablesSummary: TablesSummary;
  tablesByZone: TablesByZone;

  activeOrdersCount: number;
  kitchenLoad: number;
  barLoad: number;
  kitchenPendingItems: number;
  barPendingItems: number;

  recentReservations: UpcomingReservation[];
  revenueByCategory: Array<{
    name: string;
    value: number;
  }>;
}
