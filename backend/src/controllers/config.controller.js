import SystemConfig from "../models/SystemConfig.js";
import Product from "../models/Product.js";
import ActivityLog from "../models/ActivityLog.js";
import { ok, badRequest } from "../utils/response.js";
import { logger } from "../config/logger.js";
import { getIo } from "../utils/socketEvents.js";

/**
 * Obtiene la configuración activa del sistema.
 * Si no existe, crea un registro por defecto.
 */
export const getSystemConfig = async (req, res, next) => {
  try {
    let config = await SystemConfig.findOne().lean();
    if (!config) {
      config = await SystemConfig.create({});
    }
    return ok(res, config, "Configuración obtenida correctamente");
  } catch (error) {
    logger.error("[Config] Error al obtener configuración:", error);
    next(error);
  }
};

/**
 * Actualiza la configuración del sistema (solo administradores).
 */
export const updateSystemConfig = async (req, res, next) => {
  try {
    const updates = req.body;
    if (!updates || typeof updates !== "object") {
      return badRequest(res, "Cuerpo de configuración inválido");
    }

    let config = await SystemConfig.findOne();
    if (!config) {
      config = new SystemConfig();
    }

    if (updates.business) {
      config.business = { ...config.business.toObject(), ...updates.business };
    }
    if (updates.pos) {
      config.pos = { ...config.pos.toObject(), ...updates.pos };
    }
    if (updates.loyalty) {
      config.loyalty = { ...config.loyalty.toObject(), ...updates.loyalty };
    }
    if (updates.notifications) {
      config.notifications = {
        ...(config.notifications?.toObject?.() || {}),
        ...updates.notifications,
      };
    }
    if (updates.homeFeatured) {
      config.homeFeatured = { ...config.homeFeatured?.toObject?.() || {}, ...updates.homeFeatured };
    }

    config.updatedBy = req.user?.id || null;
    await config.save();

    try {
      getIo()?.emit("config:updated", config.toObject());
    } catch {
      // Best-effort socket sync
    }

    await ActivityLog.create({
      userId: req.user?._id || req.user?.id || undefined,
      userName: req.user?.name || req.user?.email || "Admin",
      userRole: req.user?.role || "admin",
      activityType: "settings_updated",
      description: `Configuración del sistema actualizada (${Object.keys(updates).join(", ")})`,
      metadata: { sections: Object.keys(updates) },
    }).catch(() => {});

    logger.info(`[Config] Configuración actualizada por usuario ${req.user?.id}`);
    return ok(res, config, "Configuración actualizada exitosamente");
  } catch (error) {
    logger.error("[Config] Error al actualizar configuración:", error);
    next(error);
  }
};

/**
 * Obtiene los productos destacados configurados para la página de inicio (Público).
 */
export const getHomeFeatured = async (req, res, next) => {
  try {
    let config = await SystemConfig.findOne()
      .populate({
        path: "homeFeatured.productIds",
        select: "name price cost category type description image rating isAvailable available featured",
      })
      .lean();

    if (!config) {
      config = await SystemConfig.create({});
    }

    const homeFeatured = config.homeFeatured || {
      headline: "Selección de la Casa",
      subtitle: "Cócteles insignia y creaciones culinarias curadas por nuestro equipo.",
      badge: "Destacados de Barra & Cocina",
      maxItems: 6,
      productIds: [],
    };

    let populatedProducts = (homeFeatured.productIds || []).filter(Boolean);

    // Fallback: si no hay productos configurados o hay menos de 2, buscar automáticamente
    if (populatedProducts.length < 2) {
      const fallbackProducts = await Product.find({
        $or: [{ isAvailable: true }, { available: true }],
      })
        .sort({ featured: -1, rating: -1, createdAt: -1 })
        .limit(homeFeatured.maxItems || 6)
        .select("name price cost category type description image rating isAvailable available featured")
        .lean();

      populatedProducts = fallbackProducts;
    }

    const normalizedProducts = populatedProducts.map((p) => ({
      id: String(p._id || p.id),
      _id: p._id,
      name: p.name,
      price: p.price ?? 0,
      dynamicPrice: p.price ?? 0,
      cost: p.cost ?? 0,
      category: p.category ?? "General",
      type: p.type ?? "drink",
      description: p.description ?? "",
      image: p.image ?? "",
      rating: p.rating ?? 5,
      isAvailable: p.isAvailable ?? p.available ?? true,
      available: p.available ?? p.isAvailable ?? true,
      featured: p.featured ?? true,
    }));

    return ok(res, {
      headline: homeFeatured.headline || "Nuestra Selección de Autor",
      subtitle: homeFeatured.subtitle || "Las creaciones y platos más aclamados de nuestra barra y cocina",
      badge: homeFeatured.badge || "Recomendados de la Casa",
      maxItems: homeFeatured.maxItems || 6,
      productIds: (homeFeatured.productIds || []).map((p) => String(p._id || p)),
      products: normalizedProducts,
    }, "Destacados de inicio obtenidos correctamente");
  } catch (error) {
    logger.error("[Config] Error al obtener destacados de inicio:", error);
    next(error);
  }
};

/**
 * Actualiza la selección de destacados de la página de inicio (Admin/Manager).
 */
export const updateHomeFeatured = async (req, res, next) => {
  try {
    const { headline, subtitle, badge, maxItems, productIds } = req.body;

    let config = await SystemConfig.findOne();
    if (!config) {
      config = new SystemConfig();
    }

    if (!config.homeFeatured) {
      config.homeFeatured = {};
    }

    if (headline !== undefined) config.homeFeatured.headline = String(headline).trim();
    if (subtitle !== undefined) config.homeFeatured.subtitle = String(subtitle).trim();
    if (badge !== undefined) config.homeFeatured.badge = String(badge).trim();
    if (maxItems !== undefined) {
      const limit = Math.min(8, Math.max(2, Number(maxItems) || 6));
      config.homeFeatured.maxItems = limit;
    }

    if (Array.isArray(productIds)) {
      const limit = config.homeFeatured.maxItems || 6;
      config.homeFeatured.productIds = productIds.slice(0, limit);
    }

    config.updatedBy = req.user?.id || null;
    await config.save();

    logger.info(`[Config] Destacados de inicio actualizados por usuario ${req.user?.id}`);
    return ok(res, config.homeFeatured, "Destacados de inicio actualizados correctamente");
  } catch (error) {
    logger.error("[Config] Error al actualizar destacados de inicio:", error);
    next(error);
  }
};

const DEFAULT_WEB_SCHEDULE = {
  openHour: 18,
  closeHour: 4,
  scheduleSummary: "Mar a Jue: 18:00 - 02:00 | Vie y Sáb: 18:00 - 04:00",
  openLabel: "Barra y Fuegos en Servicio",
  closedLabel: "Reservas Online Disponibles",
  addressNote: "Valet Parking y Salón Climatizado",
  whatsappPhone: "5491158294412",
  whatsappLabel: "WhatsApp Barra VIP",
  clientWebUrl: "",
};

const DEFAULT_WEB_PILLARS = [
  {
    id: "bar",
    tag: "Barra & Spirits",
    title: "Cócteles de Autor",
    subtitle: "Clarificados botánicos, ahumados y hielo tallado a mano",
    href: "/cliente/carta?type=drink",
    iconKey: "bar",
    image: "https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=800&q=80",
    enabled: true,
  },
  {
    id: "kitchen",
    tag: "Cocina Viva",
    title: "Cocina de Fuegos & Tapas",
    subtitle: "Cortes madurados, tapas ahumadas y bocados para compartir",
    href: "/cliente/carta?type=food",
    iconKey: "kitchen",
    image: "https://images.unsplash.com/photo-1544025162-d76694265947?w=800&q=80",
    enabled: true,
  },
  {
    id: "cava",
    tag: "Cava Nebula",
    title: "Cava & Destilados Puros",
    subtitle: "Etiquetas seleccionadas, whiskies de autor y aperitivos",
    href: "/cliente/carta?category=Vinos",
    iconKey: "cava",
    image: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=800&q=80",
    enabled: true,
  },
  {
    id: "sweets",
    tag: "Cierre Dulce",
    title: "Postres & Sobremesa",
    subtitle: "Chocolates amargos, pastelería fina y digestivos nocturnos",
    href: "/cliente/carta?category=Postres",
    iconKey: "sweets",
    image: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=800&q=80",
    enabled: true,
  },
];

const VALID_PILLAR_ICONS = ["bar", "kitchen", "cava", "sweets"];

const buildHomeFeaturedResponse = async (configDoc) => {
  const homeFeatured = configDoc?.homeFeatured || {
    headline: "Selección de la Casa",
    subtitle: "Cócteles insignia y creaciones culinarias curadas por nuestro equipo.",
    badge: "Destacados de Barra & Cocina",
    maxItems: 6,
    productIds: [],
  };

  let populatedProducts = (homeFeatured.productIds || []).filter(Boolean);
  if (populatedProducts.length === 0) {
    populatedProducts = await Product.find({
      $or: [{ isAvailable: true }, { available: true }],
    })
      .sort({ featured: -1, rating: -1, createdAt: -1 })
      .limit(homeFeatured.maxItems || 6)
      .select("name price cost category type description image rating isAvailable available featured")
      .lean();
  }

  const normalizedProducts = populatedProducts.map((p) => ({
    id: String(p._id || p.id),
    _id: p._id,
    name: p.name,
    price: p.price ?? 0,
    dynamicPrice: p.price ?? 0,
    cost: p.cost ?? 0,
    category: p.category ?? "General",
    type: p.type ?? "drink",
    description: p.description ?? "",
    image: p.image ?? "",
    rating: p.rating ?? 5,
    isAvailable: p.isAvailable ?? p.available ?? true,
    available: p.available ?? p.isAvailable ?? true,
    featured: p.featured ?? true,
  }));

  return {
    headline: homeFeatured.headline || "Nuestra Selección de Autor",
    subtitle: homeFeatured.subtitle || "Las creaciones y platos más aclamados de nuestra barra y cocina",
    badge: homeFeatured.badge || "Recomendados de la Casa",
    maxItems: homeFeatured.maxItems || 6,
    productIds: (homeFeatured.productIds || []).map((p) => String(p._id || p)),
    products: normalizedProducts,
  };
};

/**
 * Devuelve la configuración completa del portal web cliente (Público).
 */
export const getWebShowcase = async (req, res, next) => {
  try {
    let config = await SystemConfig.findOne()
      .populate({
        path: "homeFeatured.productIds",
        select: "name price cost category type description image rating isAvailable available featured",
      })
      .lean();

    if (!config) {
      config = (await SystemConfig.create({})).toObject();
    }

    const homeFeatured = await buildHomeFeaturedResponse(config);
    const webSchedule = {
      ...DEFAULT_WEB_SCHEDULE,
      ...(config.webSchedule || {}),
    };
    const webPillars =
      Array.isArray(config.webPillars) && config.webPillars.length > 0
        ? config.webPillars
        : DEFAULT_WEB_PILLARS;

    return ok(
      res,
      {
        business: {
          name: config.business?.name || "Nebula Bar & Lounge",
          phone: config.business?.phone || "",
          address: config.business?.address || "",
          openingHours: config.business?.openingHours || "19:00 - 05:00",
          currencySymbol: config.business?.currencySymbol || "$",
        },
        homeFeatured,
        webSchedule,
        webPillars,
        pos: {
          suggestedTipPercent: Number(config.pos?.suggestedTipPercent ?? 10),
        },
      },
      "Configuración web obtenida correctamente"
    );
  } catch (error) {
    logger.error("[Config] Error al obtener web-showcase:", error);
    next(error);
  }
};

/**
 * Actualiza homeFeatured, webSchedule y/o webPillars desde Desktop (Admin/Manager).
 */
export const updateWebShowcase = async (req, res, next) => {
  try {
    const { homeFeatured, webSchedule, webPillars, business } = req.body || {};

    let config = await SystemConfig.findOne();
    if (!config) {
      config = new SystemConfig();
    }

    const updatedSections = [];

    if (homeFeatured && typeof homeFeatured === "object") {
      const current = config.homeFeatured?.toObject?.() || {};
      const nextLimit = Math.min(8, Math.max(2, Number(homeFeatured.maxItems ?? current.maxItems) || 6));
      config.homeFeatured = {
        ...current,
        headline:
          homeFeatured.headline !== undefined
            ? String(homeFeatured.headline).trim()
            : current.headline,
        subtitle:
          homeFeatured.subtitle !== undefined
            ? String(homeFeatured.subtitle).trim()
            : current.subtitle,
        badge:
          homeFeatured.badge !== undefined
            ? String(homeFeatured.badge).trim()
            : current.badge,
        maxItems: nextLimit,
        productIds: Array.isArray(homeFeatured.productIds)
          ? homeFeatured.productIds.filter(Boolean).slice(0, nextLimit)
          : current.productIds || [],
      };
      updatedSections.push("homeFeatured");
    }

    if (webSchedule && typeof webSchedule === "object") {
      const current = config.webSchedule?.toObject?.() || { ...DEFAULT_WEB_SCHEDULE };
      const clampHour = (val, fallback) => {
        const n = Number(val);
        return Number.isFinite(n) ? Math.min(23, Math.max(0, Math.round(n))) : fallback;
      };
      const cleanPhone =
        webSchedule.whatsappPhone !== undefined
          ? String(webSchedule.whatsappPhone).replace(/[^\d]/g, "").slice(0, 18)
          : current.whatsappPhone;

      config.webSchedule = {
        openHour: clampHour(webSchedule.openHour, current.openHour ?? 18),
        closeHour: clampHour(webSchedule.closeHour, current.closeHour ?? 4),
        scheduleSummary:
          webSchedule.scheduleSummary !== undefined
            ? String(webSchedule.scheduleSummary).trim().slice(0, 160)
            : current.scheduleSummary,
        openLabel:
          webSchedule.openLabel !== undefined
            ? String(webSchedule.openLabel).trim().slice(0, 80)
            : current.openLabel,
        closedLabel:
          webSchedule.closedLabel !== undefined
            ? String(webSchedule.closedLabel).trim().slice(0, 80)
            : current.closedLabel,
        addressNote:
          webSchedule.addressNote !== undefined
            ? String(webSchedule.addressNote).trim().slice(0, 120)
            : current.addressNote,
        whatsappPhone: cleanPhone,
        whatsappLabel:
          webSchedule.whatsappLabel !== undefined
            ? String(webSchedule.whatsappLabel).trim().slice(0, 60)
            : current.whatsappLabel,
        clientWebUrl:
          webSchedule.clientWebUrl !== undefined
            ? String(webSchedule.clientWebUrl).trim().slice(0, 200)
            : current.clientWebUrl,
      };
      updatedSections.push("webSchedule");
    }

    if (Array.isArray(webPillars)) {
      config.webPillars = webPillars.slice(0, 4).map((p, idx) => ({
        id: String(p?.id || `pillar-${idx + 1}`).trim().slice(0, 40),
        tag: String(p?.tag || "Experiencia").trim().slice(0, 40),
        title: String(p?.title || "Sector").trim().slice(0, 60),
        subtitle: String(p?.subtitle || "").trim().slice(0, 160),
        href: String(p?.href || "/cliente/carta").trim().slice(0, 160),
        iconKey: VALID_PILLAR_ICONS.includes(p?.iconKey) ? p.iconKey : "bar",
        image: String(p?.image || "").trim().slice(0, 400),
        enabled: p?.enabled !== false,
      }));
      updatedSections.push("webPillars");
    }

    if (business && typeof business === "object") {
      const curBiz = config.business?.toObject?.() || {};
      if (business.address !== undefined) curBiz.address = String(business.address).trim();
      if (business.phone !== undefined) curBiz.phone = String(business.phone).trim();
      config.business = curBiz;
      updatedSections.push("business");
    }

    config.updatedBy = req.user?.id || null;
    await config.save();

    try {
      getIo()?.emit("config:updated", config.toObject());
    } catch {
      // Best-effort socket sync
    }

    await ActivityLog.create({
      userId: req.user?._id || req.user?.id || undefined,
      userName: req.user?.name || req.user?.email || "Admin",
      userRole: req.user?.role || "admin",
      activityType: "settings_updated",
      description: `Portal web actualizado (${updatedSections.join(", ") || "sin cambios"})`,
      metadata: { sections: updatedSections },
    }).catch(() => {});

    const populated = await SystemConfig.findById(config._id)
      .populate({
        path: "homeFeatured.productIds",
        select: "name price cost category type description image rating isAvailable available featured",
      })
      .lean();

    const homeFeaturedRes = await buildHomeFeaturedResponse(populated);

    return ok(
      res,
      {
        business: {
          name: populated.business?.name || "Nebula Bar & Lounge",
          phone: populated.business?.phone || "",
          address: populated.business?.address || "",
          openingHours: populated.business?.openingHours || "19:00 - 05:00",
          currencySymbol: populated.business?.currencySymbol || "$",
        },
        homeFeatured: homeFeaturedRes,
        webSchedule: { ...DEFAULT_WEB_SCHEDULE, ...(populated.webSchedule || {}) },
        webPillars:
          Array.isArray(populated.webPillars) && populated.webPillars.length > 0
            ? populated.webPillars
            : DEFAULT_WEB_PILLARS,
        pos: {
          suggestedTipPercent: Number(populated.pos?.suggestedTipPercent ?? 10),
        },
      },
      "Portal web actualizado correctamente"
    );
  } catch (error) {
    logger.error("[Config] Error al actualizar web-showcase:", error);
    next(error);
  }
};
