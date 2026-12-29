import InventoryItem from "../models/InventoryItem.js";
import Order from "../models/Order.js";
import Table from "../models/Table.js";
import Reservation from "../models/Reservation.js";
import User from "../models/User.js";
import SystemConfig from "../models/SystemConfig.js";
import AlertRule from "../models/AlertRule.js";
import AlertTrigger from "../models/AlertTrigger.js";
import Notification from "../models/Notification.js";
import ActivityLog from "../models/ActivityLog.js";
import { getIo } from "../utils/socketEvents.js";
import { logger } from "../config/logger.js";

export const METRIC_LABELS = {
  "inventory.low": "Insumos bajo mínimo",
  "inventory.empty": "Insumos sin stock",
  "orders.active": "Pedidos abiertos",
  "orders.delayed": "Pedidos demorados",
  "orders.today_sales": "Ventas de hoy",
  "orders.today_count": "Cantidad de pedidos hoy",
  "tables.occupied": "Mesas ocupadas",
  "reservations.pending": "Reservas pendientes hoy",
  "employees.on_shift": "Personal en turno",
};

export function compareOperator(actual, operator, threshold) {
  const a = Number(actual);
  const b = Number(threshold);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  switch (operator) {
    case ">":
      return a > b;
    case "<":
      return a < b;
    case ">=":
      return a >= b;
    case "<=":
      return a <= b;
    case "=":
      return a === b;
    case "!=":
      return a !== b;
    default:
      return false;
  }
}

export async function measureMetric(metric) {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  switch (metric) {
    case "inventory.low": {
      return InventoryItem.countDocuments({
        $expr: { $lte: ["$stock", "$minStock"] },
      });
    }
    case "inventory.empty": {
      return InventoryItem.countDocuments({ stock: { $lte: 0 } });
    }
    case "orders.active": {
      return Order.countDocuments({
        status: { $in: ["pending", "preparing", "ready"] },
      });
    }
    case "orders.delayed": {
      const cfg = await SystemConfig.findOne().select("pos").lean();
      const maxMin = Math.max(
        1,
        Number(cfg?.pos?.delayedOrderMinutesKitchen || cfg?.pos?.delayedOrderMinutesBar || 15)
      );
      const cutoff = new Date(Date.now() - maxMin * 60 * 1000);
      return Order.countDocuments({
        status: { $in: ["pending", "preparing"] },
        createdAt: { $lte: cutoff },
      });
    }
    case "orders.today_sales": {
      const rows = await Order.aggregate([
        {
          $match: {
            createdAt: { $gte: startOfDay },
            status: { $ne: "cancelled" },
          },
        },
        { $group: { _id: null, total: { $sum: { $ifNull: ["$total", 0] } } } },
      ]);
      return Math.round(Number(rows[0]?.total || 0));
    }
    case "orders.today_count": {
      return Order.countDocuments({
        createdAt: { $gte: startOfDay },
        status: { $ne: "cancelled" },
      });
    }
    case "tables.occupied": {
      return Table.countDocuments({ status: { $in: ["occupied", "billing"] } });
    }
    case "reservations.pending": {
      const endOfDay = new Date(startOfDay);
      endOfDay.setHours(23, 59, 59, 999);
      return Reservation.countDocuments({
        status: { $in: ["pending", "confirmed"] },
        startTime: { $gte: startOfDay, $lte: endOfDay },
      });
    }
    case "employees.on_shift": {
      return User.countDocuments({
        isEmployee: true,
        isActive: true,
        "attendance.currentStatus": "checked-in",
      });
    }
    default:
      return 0;
  }
}

export async function createNotificationAndEmit({
  type = "info",
  category = "system",
  title,
  message,
  priority = "medium",
  link = "",
  meta = {},
}) {
  try {
    const doc = await Notification.create({
      type,
      category,
      title,
      message,
      priority,
      link,
      meta,
      readBy: [],
    });

    const payload = {
      _id: String(doc._id),
      type: doc.type,
      category: doc.category,
      title: doc.title,
      message: doc.message,
      priority: doc.priority,
      link: doc.link,
      read: false,
      meta: doc.meta,
      createdAt: doc.createdAt.toISOString(),
    };

    try {
      getIo()?.emit("notification:new", payload);
    } catch {
      // Socket emission is best-effort
    }

    return payload;
  } catch (error) {
    logger.warn(`[Notification] Error al crear notificación: ${error.message}`);
    return null;
  }
}

export async function evaluateRuleCondition(condition) {
  const currentValue = await measureMetric(condition.metric);
  const triggered = compareOperator(currentValue, condition.operator, condition.value);
  const label = METRIC_LABELS[condition.metric] || condition.metric;
  return {
    triggered,
    currentValue,
    threshold: condition.value,
    operator: condition.operator,
    metric: condition.metric,
    message: triggered
      ? `${label}: ${currentValue} cumple condición (${condition.operator} ${condition.value}).`
      : `${label}: ${currentValue} no cumple condición (${condition.operator} ${condition.value}).`,
  };
}

export async function runAlertEvaluation({ respectCooldown = true } = {}) {
  const rules = await AlertRule.find({ enabled: true }).lean();
  const now = Date.now();
  const results = [];

  for (const rule of rules) {
    const cooldownMs = Math.max(0, Number(rule.cooldownMinutes || 0)) * 60 * 1000;
    if (respectCooldown && rule.lastTriggeredAt && cooldownMs > 0) {
      if (now - new Date(rule.lastTriggeredAt).getTime() < cooldownMs) {
        results.push({ ruleId: rule._id, ruleName: rule.name, skipped: "cooldown" });
        continue;
      }
    }

    const evalRes = await evaluateRuleCondition(rule.condition);
    if (!evalRes.triggered) {
      results.push({ ruleId: rule._id, ruleName: rule.name, triggered: false, currentValue: evalRes.currentValue });
      continue;
    }

    const trigger = await AlertTrigger.create({
      ruleId: rule._id,
      ruleName: rule.name,
      metricValue: evalRes.currentValue,
      condition: rule.condition,
      priority: rule.priority,
      message: evalRes.message,
      status: "active",
      triggeredAt: new Date(),
    });

    await AlertRule.findByIdAndUpdate(rule._id, {
      $set: { lastTriggeredAt: new Date() },
      $inc: { triggerCount: 1 },
    });

    const notifType =
      rule.priority === "critical" || rule.priority === "high"
        ? "error"
        : rule.priority === "medium"
          ? "warning"
          : "info";

    const link = rule.condition.metric.startsWith("inventory")
      ? "/inventory"
      : rule.condition.metric.startsWith("orders")
        ? "/orders"
        : rule.condition.metric.startsWith("tables")
          ? "/tables"
          : rule.condition.metric.startsWith("reservations")
            ? "/reservations"
            : rule.condition.metric.startsWith("employees")
              ? "/employees/shifts"
              : "/settings";

    if ((rule.channels || []).includes("in_app")) {
      await createNotificationAndEmit({
        type: notifType,
        category: "alert",
        title: rule.name,
        message: evalRes.message,
        priority: rule.priority,
        link,
        meta: {
          ruleId: String(rule._id),
          triggerId: String(trigger._id),
          sound: (rule.channels || []).includes("sound"),
        },
      });
    }

    if ((rule.channels || []).includes("audit")) {
      await ActivityLog.create({
        userName: "Sistema de alertas",
        userRole: "system",
        activityType: "settings_updated",
        description: `Alerta disparada (${rule.name}): ${evalRes.message}`,
        metadata: { ruleId: String(rule._id), metricValue: evalRes.currentValue },
      }).catch(() => {});
    }

    if ((rule.channels || []).includes("webhook") && rule.webhookUrl) {
      fetch(rule.webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ruleName: rule.name,
          priority: rule.priority,
          message: evalRes.message,
          metricValue: evalRes.currentValue,
          triggeredAt: trigger.triggeredAt,
        }),
      }).catch((err) => {
        logger.warn(`[Alerts] Webhook falló para ${rule.name}: ${err.message}`);
      });
    }

    try {
      getIo()?.emit("alert:triggered", {
        triggerId: String(trigger._id),
        ruleId: String(rule._id),
        ruleName: rule.name,
        priority: rule.priority,
        message: evalRes.message,
        metricValue: evalRes.currentValue,
        sound: (rule.channels || []).includes("sound"),
      });
    } catch {
      // Best effort
    }

    results.push({ ruleId: rule._id, ruleName: rule.name, triggered: true, currentValue: evalRes.currentValue });
  }

  return results;
}
