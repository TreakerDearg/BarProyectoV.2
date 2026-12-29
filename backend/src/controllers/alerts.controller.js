import mongoose from "mongoose";
import AlertRule from "../models/AlertRule.js";
import AlertTrigger from "../models/AlertTrigger.js";
import { ok, created, badRequest, notFound } from "../utils/response.js";
import { evaluateRuleCondition, runAlertEvaluation } from "../services/alertEngine.js";
import { logger } from "../config/logger.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

export const getAlertRules = async (req, res) => {
  const rules = await AlertRule.find().sort({ createdAt: -1 }).lean();
  return ok(res, { rules });
};

export const getAlertRuleById = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) return badRequest(res, "ID inválido");
  const rule = await AlertRule.findById(id).lean();
  if (!rule) return notFound(res, "Regla no encontrada");
  return ok(res, { rule });
};

export const createAlertRule = async (req, res) => {
  const { name, description, enabled, condition, channels, webhookUrl, priority, cooldownMinutes } = req.body;
  if (!name || !condition?.metric || !condition?.operator || condition?.value === undefined) {
    return badRequest(res, "Nombre y condición completa son obligatorios");
  }

  const rule = await AlertRule.create({
    name: String(name).trim(),
    description: String(description || "").trim(),
    enabled: enabled !== undefined ? Boolean(enabled) : true,
    condition: {
      type: condition.type || "threshold",
      metric: condition.metric,
      operator: condition.operator,
      value: Number(condition.value),
      timeWindow: condition.timeWindow || "",
      aggregation: condition.aggregation || "count",
    },
    channels: Array.isArray(channels) && channels.length > 0 ? channels : ["in_app"],
    webhookUrl: String(webhookUrl || "").trim(),
    priority: priority || "medium",
    cooldownMinutes: Math.max(0, Number(cooldownMinutes ?? 30)),
    createdBy: req.user?._id || req.user?.id || null,
  });

  logger.info(`[Alerts] Regla creada: ${rule.name}`);
  return created(res, { rule }, "Regla creada correctamente");
};

export const updateAlertRule = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) return badRequest(res, "ID inválido");

  const allowed = {};
  const fields = ["name", "description", "enabled", "condition", "channels", "webhookUrl", "priority", "cooldownMinutes"];
  for (const field of fields) {
    if (req.body[field] !== undefined) allowed[field] = req.body[field];
  }

  const rule = await AlertRule.findByIdAndUpdate(
    id,
    { $set: allowed },
    { returnDocument: "after", runValidators: true }
  ).lean();

  if (!rule) return notFound(res, "Regla no encontrada");
  return ok(res, { rule }, "Regla actualizada");
};

export const toggleAlertRule = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) return badRequest(res, "ID inválido");

  const existing = await AlertRule.findById(id);
  if (!existing) return notFound(res, "Regla no encontrada");

  const nextEnabled = req.body?.enabled !== undefined ? Boolean(req.body.enabled) : !existing.enabled;
  existing.enabled = nextEnabled;
  await existing.save();

  return ok(res, { rule: existing }, nextEnabled ? "Regla activada" : "Regla desactivada");
};

export const deleteAlertRule = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) return badRequest(res, "ID inválido");

  const deleted = await AlertRule.findByIdAndDelete(id).lean();
  if (!deleted) return notFound(res, "Regla no encontrada");
  await AlertTrigger.deleteMany({ ruleId: id });

  return ok(res, { id, deleted: true }, "Regla eliminada");
};

export const testAlertRule = async (req, res) => {
  const condition = req.body?.condition;
  if (!condition?.metric || !condition?.operator || condition?.value === undefined) {
    return badRequest(res, "Condición inválida para probar la regla");
  }

  const evalRes = await evaluateRuleCondition(condition);
  return ok(res, {
    success: true,
    ...evalRes,
  });
};

export const evaluateAllAlerts = async (req, res) => {
  const respectCooldown = req.body?.respectCooldown !== undefined ? Boolean(req.body.respectCooldown) : false;
  const results = await runAlertEvaluation({ respectCooldown });
  const triggeredCount = results.filter((r) => r.triggered).length;
  return ok(res, { results, triggeredCount }, `Evaluación completada: ${triggeredCount} alerta(s) disparada(s)`);
};

export const getAlertTriggers = async (req, res) => {
  const { ruleId, status, limit = 50 } = req.query;
  const filter = {};
  if (ruleId && isValidId(ruleId)) filter.ruleId = ruleId;
  if (status && status !== "all") filter.status = status;

  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
  const triggers = await AlertTrigger.find(filter)
    .sort({ triggeredAt: -1 })
    .limit(safeLimit)
    .lean();

  return ok(res, { triggers });
};

export const acknowledgeAlertTrigger = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) return badRequest(res, "ID inválido");

  const trigger = await AlertTrigger.findByIdAndUpdate(
    id,
    {
      $set: {
        status: "acknowledged",
        acknowledgedBy: req.user?._id || req.user?.id || null,
        acknowledgedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  ).lean();

  if (!trigger) return notFound(res, "Disparo no encontrado");
  return ok(res, { trigger }, "Alerta reconocida");
};

export const resolveAlertTrigger = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) return badRequest(res, "ID inválido");

  const trigger = await AlertTrigger.findByIdAndUpdate(
    id,
    {
      $set: {
        status: "resolved",
        resolvedAt: new Date(),
      },
    },
    { returnDocument: "after" }
  ).lean();

  if (!trigger) return notFound(res, "Disparo no encontrado");
  return ok(res, { trigger }, "Alerta resuelta");
};

export const getAlertStats = async (req, res) => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const startOfWeek = new Date(startOfDay);
  startOfWeek.setDate(startOfWeek.getDate() - 7);

  const [totalRules, activeRules, totalTriggers, activeTriggers, triggersToday, triggersThisWeek] =
    await Promise.all([
      AlertRule.countDocuments(),
      AlertRule.countDocuments({ enabled: true }),
      AlertTrigger.countDocuments(),
      AlertTrigger.countDocuments({ status: "active" }),
      AlertTrigger.countDocuments({ triggeredAt: { $gte: startOfDay } }),
      AlertTrigger.countDocuments({ triggeredAt: { $gte: startOfWeek } }),
    ]);

  return ok(res, {
    stats: {
      totalRules,
      activeRules,
      totalTriggers,
      activeTriggers,
      triggersToday,
      triggersThisWeek,
    },
  });
};
