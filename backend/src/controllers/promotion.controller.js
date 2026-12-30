import mongoose from "mongoose";
import Promotion from "../models/Promotion.js";
import PricingEvent from "../models/PricingEvent.js";
import { ok, badRequest, notFound } from "../utils/response.js";
import { getIO } from "../socket/index.js";
import { logger } from "../config/logger.js";
import { invalidateAllMenuCaches } from "../services/menuCacheService.js";
import { deleteImage } from "../config/cloudinary.js";
import { extractUploadedFile } from "../middlewares/upload.js";
import { unwrapMultipartJsonBody } from "../middlewares/validate.js";

/**
 * Notifica en tiempo real a clientes web, apps y terminales del salón
 */
const broadcastPromotionChange = (action, promotion) => {
  invalidateAllMenuCaches().catch(() => {});
  try {
    const io = getIO();
    if (io) {
      const payload = {
        action,
        id: promotion?._id ? promotion._id.toString() : promotion?.id,
        name: promotion?.name,
        image: promotion?.image || "",
        type: promotion?.type,
        value: promotion?.value,
        audience: promotion?.audience || "both",
        isActive: promotion?.isActive ?? false,
        schedule: promotion?.schedule,
        timestamp: new Date().toISOString(),
      };
      io.emit("promotion:update", payload);
      io.emit("promotion:change", payload);
      io.of("/tracking")?.emit("promotion:update", payload);
      logger.info(`[Socket] Promoción emitida [${action}]: ${promotion?.name || promotion?._id}`);
    }
  } catch (err) {
    logger.warn("[Socket] Error emitiendo evento de promoción:", err?.message);
  }
};

export const getPromotions = async (req, res, next) => {
  try {
    const promotions = await Promotion.find().populate("applicableProducts").sort({ createdAt: -1 });
    return ok(res, promotions);
  } catch (error) { throw error; }
};

export const getPublicPromotions = async (req, res, next) => {
  try {
    const now = new Date();
    const audience = req.query.audience === "app" || req.query.audience === "web"
      ? req.query.audience
      : "web";

    // Permitir audience matching tanto app/web como 'both' o promociones sin audiencia explícita
    const promotions = await Promotion.find({
      isActive: true,
      $or: [
        { audience: { $in: [audience, "both"] } },
        { audience: { $exists: false } },
        { audience: null },
      ],
    })
    .populate("applicableProducts", "name price image available")
    .sort({ createdAt: -1 });

    // Filtrar fechas activas con soporte tanto para schedule.startDate como root startDate
    const validPromotions = promotions.filter((promo) => {
      const start = promo.schedule?.startDate || promo.startDate;
      const end   = promo.schedule?.endDate   || promo.endDate;

      if (start && new Date(start) > now) return false;
      if (end && new Date(end) < now) return false;
      return true;
    });

    const publicPromotions = validPromotions.map((promo) => ({
      id: promo._id.toString(),
      name: promo.name,
      description: promo.description,
      image: promo.image || "",
      audience: promo.audience || "both",
      type: promo.type,
      value: promo.value,
      applicableProducts: promo.applicableProducts?.map((p) => ({
        id: p._id.toString(),
        name: p.name,
        price: p.price,
        image: p.image,
        available: p.available,
      })) || [],
      applicableCategories: promo.applicableCategories || [],
      schedule: promo.schedule ? {
        daysOfWeek: promo.schedule.daysOfWeek || [],
        startTime: promo.schedule.startTime,
        endTime: promo.schedule.endTime,
        startDate: promo.schedule.startDate,
        endDate: promo.schedule.endDate,
      } : null,
      active: promo.isActive,
    }));

    return ok(res, publicPromotions);
  } catch (error) { throw error; }
};

export const createPromotion = async (req, res, next) => {
  try {
    const body = unwrapMultipartJsonBody(req.body);
    let imageUrl = typeof body.image === "string" ? body.image.trim() : "";
    let imagePublicId = typeof body.imagePublicId === "string" ? body.imagePublicId.trim() : "";

    if (req.file) {
      const uploaded = extractUploadedFile(req.file);
      imageUrl = uploaded.url;
      imagePublicId = uploaded.publicId;
    }

    const promotion = new Promotion({
      ...body,
      image: imageUrl,
      imagePublicId,
      createdBy: req.user.id,
    });

    await promotion.save();

    await PricingEvent.create({
      type: "PROMOTION_ACTIVATED",
      title: "Nueva promoción creada",
      detail: `Promoción '${promotion.name}' creada por ${req.user.name}.`,
      level: "info",
      createdBy: req.user.id,
    });

    broadcastPromotionChange("created", promotion);

    return ok(res, promotion, "Promoción creada correctamente");
  } catch (error) { throw error; }
};

/* =========================================================
   UPDATE PROMOTION — PUT /:id
   Edita todos los campos de una promoción existente.
========================================================= */
export const updatePromotion = async (req, res, next) => {
  try {
    const { id } = req.params;
    const body = unwrapMultipartJsonBody(req.body);

    const ALLOWED = [
      "name", "description", "image", "imagePublicId", "audience", "type", "value",
      "schedule", "applicableProducts", "applicableCategories", "isActive",
    ];
    const updates = Object.fromEntries(
      Object.entries(body).filter(([k]) => ALLOWED.includes(k))
    );

    if (req.file) {
      const existing = await Promotion.findById(id).select("imagePublicId").lean();
      if (existing?.imagePublicId) {
        await deleteImage(existing.imagePublicId).catch(() => {});
      }
      const uploaded = extractUploadedFile(req.file);
      updates.image = uploaded.url;
      updates.imagePublicId = uploaded.publicId;
    } else if (updates.image === "") {
      const existing = await Promotion.findById(id).select("imagePublicId").lean();
      if (existing?.imagePublicId) {
        await deleteImage(existing.imagePublicId).catch(() => {});
      }
      updates.imagePublicId = "";
    } else if (updates.image && !updates.imagePublicId) {
      updates.imagePublicId = "";
    }

    if (Object.keys(updates).length === 0) {
      return badRequest(res, "No hay campos válidos para actualizar");
    }

    const promotion = await Promotion.findByIdAndUpdate(
      id, updates, { returnDocument: "after", runValidators: true }
    ).populate("applicableProducts", "name price image available");

    if (!promotion) return notFound(res, "Promoción no encontrada");

    await PricingEvent.create({
      type: "PROMOTION_ACTIVATED",
      title: "Promoción actualizada",
      detail: `Promoción '${promotion.name}' actualizada.`,
      level: "info",
      createdBy: req.user.id,
    }).catch(() => {}); // No fallar si PricingEvent falla

    broadcastPromotionChange("updated", promotion);

    return ok(res, promotion, "Promoción actualizada correctamente");
  } catch (error) { throw error; }
};

/* =========================================================
   TOGGLE PROMOTION — PATCH /:id/toggle
   Activa o desactiva sin eliminar.
========================================================= */
export const togglePromotion = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return badRequest(res, "ID de promoción inválido");
    }

    const existing = await Promotion.findById(id).select("name isActive").lean();
    if (!existing) return notFound(res, "Promoción no encontrada");

    const nextActive = !existing.isActive;
    const promotion = await Promotion.findByIdAndUpdate(
      id,
      { $set: { isActive: nextActive } },
      { returnDocument: "after" }
    ).populate("applicableProducts", "name price image available");

    if (!promotion) return notFound(res, "Promoción no encontrada");

    const action = nextActive ? "activada" : "desactivada";

    await PricingEvent.create({
      type: "PROMOTION_ACTIVATED",
      title: `Promoción ${action}`,
      detail: `Promoción '${existing.name}' ${action} por ${req.user?.name || req.user?.id || "admin"}.`,
      level: nextActive ? "info" : "warn",
      createdBy: req.user?.id,
    }).catch(() => {});

    broadcastPromotionChange(nextActive ? "activated" : "deactivated", promotion);

    return ok(res, promotion, `Promoción ${action} correctamente`);
  } catch (error) {
    return next(error);
  }
};

export const deletePromotion = async (req, res, next) => {
  try {
    const promotion = await Promotion.findByIdAndDelete(req.params.id);
    if (!promotion) return notFound(res, "Promoción no encontrada");

    if (promotion.imagePublicId) {
      await deleteImage(promotion.imagePublicId).catch(() => {});
    }

    broadcastPromotionChange("deleted", promotion);

    return ok(res, null, "Promoción eliminada");
  } catch (error) { throw error; }
};

/* =========================================================
   EXPRESS HAPPY HOUR — POST /express-happy-hour
   Dispara o extiende un Happy Hour instantáneo
========================================================= */
export const triggerExpressHappyHour = async (req, res, next) => {
  try {
    const { durationMinutes = 30, discountPercent = 25, name = "Happy Hour Express" } = req.body;

    const now = new Date();
    const endTime = new Date(now.getTime() + Number(durationMinutes) * 60 * 1000);

    // Buscar si ya existe una promo Express activa
    let promo = await Promotion.findOne({ name: "Happy Hour Express", isActive: true });

    if (promo) {
      // Extender horario
      promo.schedule = {
        ...(promo.schedule || {}),
        startDate: now,
        endDate: endTime,
      };
      promo.value = Number(discountPercent);
      await promo.save();
    } else {
      promo = new Promotion({
        name,
        description: `Happy Hour express de ${discountPercent}% de descuento activo por ${durationMinutes} minutos.`,
        audience: "both",
        type: "PERCENT",
        value: Number(discountPercent),
        isActive: true,
        applicableCategories: [],
        applicableProducts: [],
        schedule: {
          startDate: now,
          endDate: endTime,
        },
        createdBy: req.user.id,
      });
      await promo.save();
    }

    await PricingEvent.create({
      type: "HAPPY_HOUR_STARTED",
      title: "Happy Hour Express Activado",
      detail: `${durationMinutes} minutos al ${discountPercent}% de descuento.`,
      level: "info",
      createdBy: req.user.id,
    }).catch(() => {});

    broadcastPromotionChange("express_happy_hour", promo);

    return ok(res, promo, "Happy Hour Express activado con éxito");
  } catch (error) { throw error; }
};
