import mongoose from "mongoose";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import Table from "../models/Table.js";

const getOrderTotal = (order) => Number(order?.total ?? 0);

const getItemName = (item) => item?.name || item?.product?.name || "Sin nombre";

const generateTableCode = () => String(Math.floor(100 + Math.random() * 900));

/**
 * Repara mesas heredadas/sembradas en estado "occupied" que carecen de currentSessionId
 * para que puedan recibir comandas, cobrarse y cerrarse a mantenimiento sin errores 400.
 */
const healOrphanOccupiedTables = async (tables = []) => {
  const orphans = tables.filter(
    (t) => t?.status === "occupied" && !t?.currentSessionId && t?._id
  );
  if (!orphans.length) return tables;

  const now = new Date();
  for (const table of orphans) {
    const newSessionId = new mongoose.Types.ObjectId().toString();
    const openedAt = table.openedAt || now;
    const tableCode = table.tableCode || generateTableCode();

    await Table.updateOne(
      { _id: table._id, status: "occupied", $or: [{ currentSessionId: null }, { currentSessionId: "" }, { currentSessionId: { $exists: false } }] },
      {
        $set: {
          currentSessionId: newSessionId,
          openedAt,
          isLocked: true,
          tableCode,
        },
      }
    );

    await Order.updateMany(
      {
        table: table._id,
        sessionStatus: "open",
        $or: [{ sessionId: null }, { sessionId: "" }, { sessionId: { $exists: false } }],
      },
      { $set: { sessionId: newSessionId } }
    );

    table.currentSessionId = newSessionId;
    table.openedAt = openedAt;
    table.isLocked = true;
    table.tableCode = tableCode;
  }

  return tables;
};

export const summarizeOrders = (orders = []) => {
  return orders.reduce(
    (acc, order) => {
      const normalizedOrder = {
        ...order,
        subtotal: Number(order.subtotal ?? 0),
        discountTotal: Number(order.discountTotal ?? 0),
        discountAmount: Number(order.discountTotal ?? 0),
      };
      acc.orders.push(normalizedOrder);
      acc.subtotalAmount += normalizedOrder.subtotal;
      acc.discountTotal += normalizedOrder.discountTotal;
      acc.totalAmount += getOrderTotal(order);
      if (order.status === "pending" || order.status === "in-progress") {
        acc.pendingOrdersCount += 1;
      }
      acc.totalItems += (order.items || []).reduce(
        (sum, item) => sum + Number(item.quantity || 0),
        0
      );

      for (const item of order.items || []) {
        const qty = Number(item.quantity || 0);
        const name = getItemName(item);
        acc.itemCounts[name] = (acc.itemCounts[name] || 0) + qty;
        if (item.status === "ready") {
          acc.readyItemsCount += qty;
        }
      }

      return acc;
    },
    {
      orders: [],
      subtotalAmount: 0,
      discountTotal: 0,
      totalAmount: 0,
      totalItems: 0,
      itemCounts: {},
      activeOrderCount: 0,
      pendingOrdersCount: 0,
      readyItemsCount: 0,
    }
  );
};

export const attachTableSummaries = async (tables = []) => {
  if (!tables || !Array.isArray(tables) || !tables.length) return [];

  await healOrphanOccupiedTables(tables);

  const tableIds = tables.map((t) => t._id);
  const activeSessionIds = tables
    .map((t) => t.currentSessionId)
    .filter(Boolean);

  const orders = activeSessionIds.length
    ? await Order.find({
        table: { $in: tableIds },
        sessionId: { $in: activeSessionIds },
        sessionStatus: "open",
      })
        .populate("items.product", "name type price")
        .lean()
    : [];

  const payments = activeSessionIds.length
    ? await Payment.find({
        table: { $in: tableIds },
        sessionId: { $in: activeSessionIds },
        status: "completed",
      }).lean()
    : [];

  const ordersByTableSession = new Map();
  for (const order of orders) {
    const key = `${order.table?.toString()}:${order.sessionId || ""}`;
    if (!ordersByTableSession.has(key)) ordersByTableSession.set(key, []);
    ordersByTableSession.get(key).push(order);
  }

  const paidByTableSession = payments.reduce((acc, payment) => {
    const key = `${payment.table?.toString()}:${payment.sessionId || ""}`;
    acc[key] = (acc[key] || 0) + Number(payment.amount || 0);
    return acc;
  }, {});

  return tables.map((table) => {
    const sessionId = table.currentSessionId || "";
    const key = `${table._id.toString()}:${sessionId}`;
    const summary = summarizeOrders(ordersByTableSession.get(key) || []);
    const totalPaid = paidByTableSession[key] || 0;
    const totalAmount = Number(summary.totalAmount.toFixed(2));

    return {
      ...table,
      orders: summary.orders,
      subtotalAmount: Number(summary.subtotalAmount.toFixed(2)),
      discountTotal: Number(summary.discountTotal.toFixed(2)),
      totalAmount,
      totalItems: summary.totalItems,
      itemCounts: summary.itemCounts,
      activeOrderCount: summary.orders.length,
      pendingOrdersCount: summary.pendingOrdersCount,
      readyItemsCount: summary.readyItemsCount,
      totalPaid: Number(totalPaid.toFixed(2)),
      balanceDue: Number(Math.max(0, totalAmount - totalPaid).toFixed(2)),
    };
  });
};

export const attachTableSummary = async (table) => {
  if (!table) return null;
  const [decorated] = await attachTableSummaries([table]);
  return decorated || table;
};

export const releaseExpiredMaintenanceTables = async () => {
  const expired = await Table.find({
    status: "maintenance",
    maintenanceUntil: { $ne: null, $lte: new Date() },
  });

  const released = [];
  for (const table of expired) {
    table.release();
    await table.save();
    released.push(await Table.findById(table._id).lean());
  }

  return released.filter(Boolean);
};
