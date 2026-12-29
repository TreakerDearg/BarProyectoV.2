import DynamicPricingRule from "../models/DynamicPricingRule.js";
import Promotion from "../models/Promotion.js";

const DAY_ALIASES = {
  0: ["0", "sun", "sunday", "dom", "domingo"],
  1: ["1", "mon", "monday", "lun", "lunes"],
  2: ["2", "tue", "tuesday", "mar", "martes"],
  3: ["3", "wed", "wednesday", "mie", "mié", "miercoles", "miércoles"],
  4: ["4", "thu", "thursday", "jue", "jueves"],
  5: ["5", "fri", "friday", "vie", "viernes"],
  6: ["6", "sat", "saturday", "sab", "sáb", "sabado", "sábado"],
};

const roundMoney = (val) => Math.round((Number(val) || 0) * 100) / 100;

const normalizeText = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const parseTimeToMinutes = (timeStr) => {
  if (!timeStr || typeof timeStr !== "string" || !timeStr.includes(":")) return null;
  const [hStr, mStr] = timeStr.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
};

/**
 * Determina si una promoción está vigente en la fecha/hora actual.
 * - Soporta startDate/endDate (Happy Hour Express).
 * - Si daysOfWeek está vacío, aplica todos los días.
 * - Soporta días en inglés o español y franjas nocturnas (ej. 22:00 a 02:00).
 */
export function isPromotionCurrentlyActive(promo, now = new Date()) {
  if (!promo || !promo.isActive) return false;

  const schedule = promo.schedule || {};
  const startDate = schedule.startDate || promo.startDate;
  const endDate = schedule.endDate || promo.endDate;

  if (startDate) {
    const sDate = new Date(startDate);
    if (!Number.isNaN(sDate.getTime()) && sDate > now) return false;
  }
  if (endDate) {
    const eDate = new Date(endDate);
    if (!Number.isNaN(eDate.getTime()) && eDate < now) return false;
  }

  const days = Array.isArray(schedule.daysOfWeek) ? schedule.daysOfWeek : [];
  if (days.length > 0) {
    const todayIdx = now.getDay();
    const todayAliases = DAY_ALIASES[todayIdx] || [];
    const normalizedDays = days.map((d) => normalizeText(d));
    const matchesDay = normalizedDays.some((d) => todayAliases.includes(d));
    if (!matchesDay) return false;
  }

  const startMin = parseTimeToMinutes(schedule.startTime);
  const endMin = parseTimeToMinutes(schedule.endTime);
  if (startMin !== null && endMin !== null) {
    const currentMin = now.getHours() * 60 + now.getMinutes();
    if (startMin <= endMin) {
      if (currentMin < startMin || currentMin > endMin) return false;
    } else {
      // Franja que cruza medianoche (ej. 22:00 - 02:00)
      if (currentMin < startMin && currentMin > endMin) return false;
    }
  }

  return true;
}

/**
 * Carga reglas dinámicas y promociones vigentes en 1 sola consulta por lote.
 */
export async function loadPricingContext({ audience = null, now = new Date() } = {}) {
  const promoQuery = { isActive: true };
  if (audience === "web" || audience === "app") {
    promoQuery.$or = [
      { audience: { $in: [audience, "both"] } },
      { audience: { $exists: false } },
      { audience: null },
    ];
  }

  const [globalRule, autoPromoRule, rawPromotions] = await Promise.all([
    DynamicPricingRule.findOne({ name: "GLOBAL_BASE", isActive: true }).lean(),
    DynamicPricingRule.findOne({ name: "GLOBAL_AUTO_PROMOTIONS" }).lean(),
    Promotion.find(promoQuery).lean(),
  ]);

  const multiplier =
    globalRule && Number(globalRule.multiplier) > 0 ? Number(globalRule.multiplier) : 1.0;
  const autoPromotionsEnabled = autoPromoRule ? Boolean(autoPromoRule.isActive) : true;
  const activePromotions = autoPromotionsEnabled
    ? rawPromotions.filter((p) => isPromotionCurrentlyActive(p, now))
    : [];

  return {
    multiplier,
    autoPromotionsEnabled,
    activePromotions,
    now,
  };
}

function promoMatchesProduct(promo, product) {
  const productId = product?._id?.toString?.() || product?.id?.toString?.() || "";
  const productCategory = normalizeText(product?.category);

  const appProducts = Array.isArray(promo.applicableProducts) ? promo.applicableProducts : [];
  const appCategories = Array.isArray(promo.applicableCategories) ? promo.applicableCategories : [];

  // Promoción global (sin productos ni categorías específicas, ej. Happy Hour Express)
  if (appProducts.length === 0 && appCategories.length === 0) {
    return true;
  }

  if (productId && appProducts.some((id) => (id?._id || id)?.toString?.() === productId)) {
    return true;
  }

  if (productCategory && appCategories.some((cat) => normalizeText(cat) === productCategory)) {
    return true;
  }

  return false;
}

/**
 * Selecciona la mejor promoción aplicable para un producto ya ajustado por multiplicador.
 */
export function evaluatePromotionForProduct(product, priceAfterMultiplier, activePromotions = []) {
  if (!activePromotions?.length || priceAfterMultiplier <= 0) return null;

  let best = null;
  let bestScore = -1;

  for (const promo of activePromotions) {
    if (!promoMatchesProduct(promo, product)) continue;

    const value = Number(promo.value) || 0;
    let promoPrice = priceAfterMultiplier;
    let savingsPerUnit = 0;
    let effectiveDiscountPct = 0;

    if (promo.type === "PERCENT" && value > 0) {
      promoPrice = roundMoney(Math.max(0, priceAfterMultiplier * (1 - Math.min(100, value) / 100)));
      savingsPerUnit = roundMoney(Math.max(0, priceAfterMultiplier - promoPrice));
      effectiveDiscountPct = Math.min(100, value);
    } else if (promo.type === "FLAT" && value > 0) {
      promoPrice = roundMoney(Math.max(0, priceAfterMultiplier - value));
      savingsPerUnit = roundMoney(Math.max(0, priceAfterMultiplier - promoPrice));
      effectiveDiscountPct = (savingsPerUnit / priceAfterMultiplier) * 100;
    } else if (promo.type === "2X1") {
      // En 2x1, el precio unitario no baja al pedir 1 unidad; el ahorro es 50% al llevar 2
      promoPrice = priceAfterMultiplier;
      savingsPerUnit = 0;
      effectiveDiscountPct = 50;
    } else if (promo.type === "CUSTOM") {
      promoPrice = priceAfterMultiplier;
      savingsPerUnit = 0;
      effectiveDiscountPct = 1;
    } else {
      continue;
    }

    if (effectiveDiscountPct > bestScore) {
      bestScore = effectiveDiscountPct;
      best = {
        id: promo._id?.toString?.() || promo.id || "",
        name: promo.name || "Promoción",
        description: promo.description || "",
        audience: promo.audience || "both",
        type: promo.type,
        value,
        promoPrice: promo.type === "PERCENT" || promo.type === "FLAT" ? promoPrice : null,
        savingsPerUnit,
      };
    }
  }

  return best;
}

/**
 * Calcula el desglose completo de precio para un producto dado un contexto precargado.
 * Respeta el flujo: base -> multiplicador -> mejor promoción activa.
 */
export function computeProductPricingFromContext(product, context) {
  const basePrice = roundMoney(product?.price || 0);
  const multiplier = context?.multiplier ?? 1.0;
  const multiplierPrice = roundMoney(basePrice * multiplier);
  const activePromotion = evaluatePromotionForProduct(
    product,
    multiplierPrice,
    context?.activePromotions || []
  );

  const finalPrice =
    activePromotion && activePromotion.promoPrice !== null
      ? activePromotion.promoPrice
      : multiplierPrice;

  return {
    basePrice,
    multiplier,
    multiplierPrice,
    finalPrice,
    hasDynamicMarkup: Math.abs(multiplier - 1) >= 0.01,
    hasDiscount: finalPrice < basePrice || activePromotion?.type === "2X1",
    activePromotion,
  };
}

/**
 * Calcula mapa productId -> pricingBreakdown en una sola pasada de DB.
 */
export async function calculateProductsPricingMap(products = [], options = {}) {
  const context = options.context || (await loadPricingContext(options));
  const map = new Map();
  for (const product of products) {
    const id = product?._id?.toString?.() || product?.id?.toString?.();
    if (!id) continue;
    map.set(id, computeProductPricingFromContext(product, context));
  }
  return { context, pricingMap: map };
}

/**
 * Desglose para un único producto.
 */
export async function calculateProductPricingBreakdown(product, options = {}) {
  const context = options.context || (await loadPricingContext(options));
  return computeProductPricingFromContext(product, context);
}

/**
 * Contrato legacy retrocompatible: devuelve el precio numérico final.
 */
export const calculateProductPrice = async (product, options = {}) => {
  const breakdown = await calculateProductPricingBreakdown(product, options);
  return breakdown.finalPrice;
};
