import Order from "../models/Order.js";
import Table from "../models/Table.js";
import Reservation from "../models/Reservation.js";
import Discount from "../models/Discount.js";
import RouletteLog from "../models/RouletteLog.js";
import Payment from "../models/Payment.js";
import { logger } from "../config/logger.js";
import { getIO } from "../socket/index.js";
import { ok } from "../utils/response.js";

import { calculateKPIs } from "../services/dashboard/kpiCalculator.js";
import { getInventoryMetrics } from "../services/dashboard/inventoryMetrics.js";
import {
  aggregateTableStatus,
  buildTablesByZone,
  buildTablesSummary,
  calculateOperationalLoad,
  countPendingItemsByType,
  formatUpcomingReservations,
} from "../services/dashboard/serviceMetrics.js";
import {
  calculateHourlyPerformance,
  calculatePaymentMetrics,
  calculatePeakHours,
  calculateProductMetrics,
  calculateRevenueByField,
  calculateSalesByDay,
  calculateVersusStats,
} from "../services/dashboard/salesMetrics.js";

export const getDashboardStats = async (req, res) => {
  try {
    const { range = "7" } = req.query;
    const view = req.query.view || req.query.mode || "all";
    const days = Math.min(Math.max(Number(range) || 7, 1), 90);

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const tomorrowStart = new Date(todayStart);
    tomorrowStart.setDate(tomorrowStart.getDate() + 1);

    const rangeStart = new Date(todayStart);
    rangeStart.setDate(rangeStart.getDate() - (days - 1));

    const prevRangeEnd = new Date(rangeStart);
    const prevRangeStart = new Date(rangeStart);
    prevRangeStart.setDate(prevRangeStart.getDate() - days);

    const [
      ordersRes,
      previousOrdersRes,
      tablesRes,
      reservationsTodayRes,
      paymentsRes,
    ] = await Promise.allSettled([
      Order.find({ createdAt: { $gte: rangeStart } })
        .populate("items.product", "name type category cost drinkStyle")
        .lean(),
      Order.find({ createdAt: { $gte: prevRangeStart, $lt: prevRangeEnd } })
        .select("total status items createdAt updatedAt")
        .populate("items.product", "cost")
        .lean(),
      Table.find().select("number status location capacity").lean(),
      Reservation.countDocuments({
        startTime: { $gte: todayStart, $lt: tomorrowStart },
        status: { $ne: "cancelled" },
      }),
      Payment.find({ createdAt: { $gte: rangeStart }, status: "completed" }).lean(),
    ]);

    const orders = ordersRes.status === "fulfilled" ? ordersRes.value : [];
    const previousOrders = previousOrdersRes.status === "fulfilled" ? previousOrdersRes.value : [];
    const tables = tablesRes.status === "fulfilled" ? tablesRes.value : [];
    const reservationsToday = reservationsTodayRes.status === "fulfilled" ? reservationsTodayRes.value : 0;
    const payments = paymentsRes.status === "fulfilled" ? paymentsRes.value : [];

    for (const [label, result] of [
      ["orders", ordersRes],
      ["previousOrders", previousOrdersRes],
      ["tables", tablesRes],
      ["reservations", reservationsTodayRes],
      ["payments", paymentsRes],
    ]) {
      if (result.status === "rejected") {
        logger.error(`[Dashboard] Error fetching ${label}: ${result.reason?.message}`);
      }
    }

    const kpis = calculateKPIs(orders, reservationsToday, todayStart, previousOrders);
    const includeInventoryDetails = view === "all" || view === "inventory" || view === "operation";
    const inventory = await getInventoryMetrics(includeInventoryDetails).catch((err) => {
      logger.error(`[Dashboard] Error calculating inventory metrics: ${err.message}`);
      return {
        totalItems: 0,
        optimalItems: 0,
        outOfStock: 0,
        lowStock: 0,
        totalCritical: 0,
        stockValue: 0,
        bySector: {
          bar: { outOfStock: 0, lowStock: 0 },
          kitchen: { outOfStock: 0, lowStock: 0 },
          general: { outOfStock: 0, lowStock: 0 },
        },
        criticalItems: [],
      };
    });

    const productMetrics = calculateProductMetrics(orders);
    const salesByDay = calculateSalesByDay(orders, days, rangeStart);

    const activeOrdersCount = orders.filter(
      (o) => o.status === "in-progress" || o.status === "pending"
    ).length;
    const kitchenLoad = calculateOperationalLoad(orders, "food");
    const barLoad = calculateOperationalLoad(orders, "drink");
    const kitchenPendingItems = countPendingItemsByType(orders, "food");
    const barPendingItems = countPendingItemsByType(orders, "drink");
    const tablesSummary = buildTablesSummary(tables);
    const tablesByZone = buildTablesByZone(tables);

    const stats = {
      kpis,
      inventory,
      timestamp: new Date().toISOString(),
      salesData: [],
      hourlyData: [],
      peakHours: [],
      topDrinks: [],
      topFoods: [],
      topProducts: [],
      tables: aggregateTableStatus(tables),
      tablesSummary,
      tablesByZone,
      recentReservations: [],
      revenueByCategory: [],
      discountsGiven: 0,
      payments: null,
      versusStats: { radarData: [], headToHead: [] },
      activeOrdersCount,
      kitchenLoad,
      barLoad,
      kitchenPendingItems,
      barPendingItems,
    };

    if (view === "all" || view === "service" || view === "operation") {
      let recentReservations = [];
      try {
        recentReservations = await Reservation.find({
          startTime: { $gte: todayStart, $lt: tomorrowStart },
          status: { $ne: "cancelled" },
        })
          .limit(8)
          .sort({ startTime: 1 })
          .select("customerName guests startTime status isVIP tableId guestDietaryRestrictions source deposit")
          .populate("tableId", "number")
          .lean();
      } catch (err) {
        logger.error(`[Dashboard] Error fetching upcoming reservations: ${err.message}`);
      }

      stats.recentReservations = formatUpcomingReservations(recentReservations);
      stats.salesData = salesByDay;
      stats.topDrinks = productMetrics.sorted.filter((p) => p.type === "drink").slice(0, 5);
      stats.topFoods = productMetrics.sorted.filter((p) => p.type === "food").slice(0, 5);
    }

    if (view === "all" || view === "analytics" || view === "sales") {
      let discounts = [];
      try {
        discounts = await Discount.find({ createdAt: { $gte: rangeStart } }).lean();
      } catch (err) {
        logger.error(`[Dashboard] Error fetching discounts: ${err.message}`);
      }

      stats.topProducts = productMetrics.sorted.slice(0, 10);
      stats.topDrinks = productMetrics.sorted.filter((p) => p.type === "drink").slice(0, 5);
      stats.topFoods = productMetrics.sorted.filter((p) => p.type === "food").slice(0, 5);
      stats.versusStats = calculateVersusStats(productMetrics.sorted);
      stats.salesData = salesByDay;
      stats.hourlyData = calculateHourlyPerformance(orders, discounts, todayStart);
      stats.peakHours = calculatePeakHours(orders);
      stats.discountsGiven = discounts
        .filter((d) => d.status !== "REJECTED")
        .reduce((acc, d) => acc + (d.amountApplied || 0), 0);
      stats.revenueByCategory = calculateRevenueByField(orders, "category");
      stats.payments = calculatePaymentMetrics(payments, tables, orders);
    }

    if (view === "all" || view === "customer") {
      let rouletteLogs = [];
      try {
        rouletteLogs = await RouletteLog.find({ createdAt: { $gte: rangeStart } }).lean();
      } catch (err) {
        logger.error(`[Dashboard] Error fetching roulette logs: ${err.message}`);
      }

      stats.rouletteSpins = {
        total: rouletteLogs.length,
        accepted: rouletteLogs.filter((l) => l.message?.toLowerCase().includes("accept")).length,
        rejected: rouletteLogs.filter((l) => l.message?.toLowerCase().includes("reject")).length,
      };
      stats.peakHours = calculatePeakHours(orders);
    }

    Object.assign(stats, kpis);

    // Emit live KPI & operational metrics only (inventory alerts arrive cleanly via REST payload without duplicating)
    try {
      const io = getIO();
      if (io) {
        const trackingNamespace = io.of("/tracking");
        trackingNamespace.emit("kpi:update", {
          userId: req.user?.id,
          kpis: stats.kpis,
          timestamp: stats.timestamp,
        });

        trackingNamespace.to("metrics").emit("metrics:update", {
          metrics: {
            activeOrdersCount,
            kitchenLoad,
            barLoad,
          },
          timestamp: stats.timestamp,
        });
      }
    } catch (socketError) {
      logger.error(`[Dashboard] Error emitiendo eventos Socket.IO: ${socketError.message}`);
    }

    return ok(res, stats);
  } catch (error) {
    logger.error(`[Dashboard] Critical Error: ${error?.message}\nStack: ${error?.stack}`);
    return res.status(500).json({
      success: false,
      message: error?.message || "Dashboard internal error",
      stack: process.env.NODE_ENV === "development" ? error?.stack : undefined,
    });
  }
};
