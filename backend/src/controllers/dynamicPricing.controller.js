import DynamicPricingRule from "../models/DynamicPricingRule.js";
import PricingEvent from "../models/PricingEvent.js";
import { ok, badRequest } from "../utils/response.js";
import { getIO } from "../socket/index.js";
import { invalidateAllMenuCaches } from "../services/menuCacheService.js";

export const getRules = async (req, res, next) => {
  try {
    const rules = await DynamicPricingRule.find().sort({ createdAt: -1 });
    return ok(res, rules);
  } catch (error) {
    throw error;
  }
};

export const updateGlobalMultiplier = async (req, res, next) => {
  try {
    const { multiplier } = req.body;
    const numeric = Number(multiplier);
    if (!Number.isFinite(numeric) || numeric < 0.1 || numeric > 5) {
      return badRequest(res, "Multiplicador inválido (debe estar entre 0.1 y 5.0)");
    }

    let rule = await DynamicPricingRule.findOne({ name: "GLOBAL_BASE" });
    const oldMultiplier = rule ? rule.multiplier : 1.0;

    if (!rule) {
      rule = new DynamicPricingRule({
        name: "GLOBAL_BASE",
        multiplier: numeric,
        isActive: true,
        createdBy: req.user.id,
      });
    } else {
      rule.multiplier = numeric;
      rule.isActive = true;
      rule.createdBy = req.user.id;
    }

    await rule.save();
    await invalidateAllMenuCaches().catch(() => {});

    const eventDoc = await PricingEvent.create({
      type: "MULTIPLIER_CHANGE",
      title: "Multiplicador global actualizado",
      detail: `${req.user.name || "Administrador"} ajustó el multiplicador global de ${oldMultiplier}x a ${numeric}x.`,
      level: "ok",
      createdBy: req.user.id,
      metadata: { oldMultiplier, newMultiplier: numeric },
    });

    try {
      const io = getIO();
      if (io) {
        io.emit("pricing:multiplier_updated", {
          multiplier: numeric,
          oldMultiplier,
          updatedBy: req.user.name || "Sistema",
          timestamp: new Date().toISOString(),
        });
        io.emit("pricing:event", eventDoc);
      }
    } catch {
      // Silencio seguro si socket no está inicializado
    }

    return ok(res, rule, "Multiplicador actualizado correctamente");
  } catch (error) {
    throw error;
  }
};

export const getAutoPromotionsStatus = async (req, res, next) => {
  try {
    const rule = await DynamicPricingRule.findOne({ name: "GLOBAL_AUTO_PROMOTIONS" });
    if (!rule) {
      return ok(res, { isAutoPromotionsEnabled: true });
    }
    return ok(res, { isAutoPromotionsEnabled: rule.isActive });
  } catch (error) {
    throw error;
  }
};

export const toggleAutoPromotionsStatus = async (req, res, next) => {
  try {
    const { isEnabled } = req.body;
    const enabledBool = Boolean(isEnabled);
    let rule = await DynamicPricingRule.findOne({ name: "GLOBAL_AUTO_PROMOTIONS" });

    if (!rule) {
      rule = new DynamicPricingRule({
        name: "GLOBAL_AUTO_PROMOTIONS",
        multiplier: 1.0,
        isActive: enabledBool,
        createdBy: req.user.id,
      });
    } else {
      rule.isActive = enabledBool;
      rule.createdBy = req.user.id;
    }

    await rule.save();
    await invalidateAllMenuCaches().catch(() => {});

    const eventDoc = await PricingEvent.create({
      type: "SYSTEM_CONFIG",
      title: enabledBool
        ? "Promociones automáticas activadas"
        : "Promociones automáticas pausadas",
      detail: `${req.user.name || "Administrador"} ${
        enabledBool ? "activó" : "pausó"
      } la aplicación automática de promociones en carta y pedidos.`,
      level: enabledBool ? "info" : "warn",
      createdBy: req.user.id,
      metadata: { autoPromotionsEnabled: enabledBool },
    });

    try {
      const io = getIO();
      if (io) {
        io.emit("pricing:auto_promotions_updated", {
          isAutoPromotionsEnabled: enabledBool,
          timestamp: new Date().toISOString(),
        });
        io.emit("pricing:event", eventDoc);
      }
    } catch {
      // Silencio seguro si socket no está inicializado
    }

    return ok(
      res,
      { isAutoPromotionsEnabled: rule.isActive },
      `Promociones automáticas ${enabledBool ? "activadas" : "pausadas"}`
    );
  } catch (error) {
    throw error;
  }
};
