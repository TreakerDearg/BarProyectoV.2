import mongoose      from "mongoose";
import { addPoints } from "../utils/points.js";
import RouletteDrink from "../models/RouletteDrink.js";
import Recipe        from "../models/Recipe.js";
import User          from "../models/User.js";
import UserRouletteStats from "../models/UserRouletteStats.js";
import { createLog } from "./rouletteLog.controller.js";
import {
  ok, created, badRequest, notFound,
} from "../utils/response.js";
import { getIo } from "../utils/socketEvents.js";
import { getRouletteConfig } from "../utils/rouletteConfig.js";
import { createNotificationAndEmit } from "../services/alertEngine.js";

const isValidId   = (id)    => mongoose.Types.ObjectId.isValid(id);
const parseWeight = (value) => { const n = Number(value); return Number.isFinite(n) && n > 0 ? n : null; };

const RARITY_ORDER = ["COMMON", "RARE", "EPIC", "LEGENDARY"];
const RARITY_FIELD_SUFFIX = {
  COMMON: "Common",
  RARE: "Rare",
  EPIC: "Epic",
  LEGENDARY: "Legendary",
};
const ALLOWED_BATCH_FIELDS = new Set([
  "weight",
  "active",
  "rarity",
  "category",
  "color",
  "pityThreshold",
  "displayOrder",
]);

/* =========================================================
   POPULATE HELPERS
   ========================================================= */
const PRODUCT_SELECT =
  "name type category drinkStyle available isActiveForPOS stock image price cost description dynamicPrice recipeId";

async function attachRecipes(drinks) {
  const recipeIds = [];

  for (const d of drinks) {
    if (d.product?.recipeId) {
      recipeIds.push(d.product.recipeId);
    }
  }

  if (!recipeIds.length) return drinks;

  const recipes = await Recipe.find({ _id: { $in: recipeIds } })
    .populate("ingredients.inventoryItem", "name unit")
    .select("_id product method steps drinkStyle ingredients totalCost")
    .lean();

  const recipeMap = new Map(recipes.map((r) => [r._id.toString(), r]));

  return drinks.map((d) => {
    if (!d.product?.recipeId) return d;
    const recipe = recipeMap.get(d.product.recipeId.toString());
    if (!recipe) return d;
    return {
      ...d,
      recipe: {
        _id:        recipe._id,
        method:     recipe.method,
        drinkStyle: recipe.drinkStyle,
        totalCost:  recipe.totalCost,
        steps:      recipe.steps,
        ingredients: recipe.ingredients.map((ing) => ({
          name:     ing.inventoryItem?.name ?? "?",
          quantity: ing.quantity,
          unit:     ing.unit,
        })),
      },
    };
  });
}

/* =========================================================
   KPI SCORE HELPER (real data only, null if unrated)
   ========================================================= */
export function computeKpiScore(user) {
  if (!user) return null;
  const avgRating = Number(user.performance?.averageRating ?? 0);
  const rawCompliance = user.compliance?.overallScore;
  const hasCompliance = typeof rawCompliance === "number" && Number.isFinite(rawCompliance);
  const hasRating = Number.isFinite(avgRating) && avgRating > 0;

  if (!hasRating && !hasCompliance) return null;
  if (hasRating && hasCompliance) return +(avgRating * 20 * 0.6 + rawCompliance * 0.4).toFixed(1);
  if (hasRating) return +(avgRating * 20).toFixed(1);
  return +rawCompliance.toFixed(1);
}

async function getUserKpiScore(userId) {
  if (!userId) return null;
  const user = await User.findById(userId).select("performance compliance").lean();
  return computeKpiScore(user);
}

/* =========================================================
   WEIGHT CALCULATION (shared pure logic)
   ========================================================= */
export function calcWeight(d, config, kpiScore, pityOverride) {
  const { rarityModifiers, kpiMinScore, kpiMaxMultiplier, pityBoostMultiplier } = config;
  const base      = parseWeight(d.weight) || 1;
  const rarityMod = rarityModifiers?.[d.rarity] ?? 1.0;

  // Stock-adaptive scaling (only when product explicitly tracks numeric stock)
  let stockMult = 1.0;
  if (d.product && typeof d.product.stock === "number") {
    const s = d.product.stock;
    if      (s <= 0) stockMult = 0.0;
    else if (s < 5)  stockMult = Math.pow(s / 5, 1.5);
    else if (s > 15) stockMult = 1.0 + Math.min((s - 15) * 0.03, 0.5);
  }

  // KPI luck buff (only when user has a real KPI score >= threshold)
  let luckMult = 1.0;
  if (
    typeof kpiScore === "number" &&
    kpiScore >= kpiMinScore &&
    (d.rarity === "EPIC" || d.rarity === "LEGENDARY")
  ) {
    luckMult = 1.0 + Math.min((kpiScore - kpiMinScore) / 100, kpiMaxMultiplier - 1);
  }

  let effectiveWeight = base * rarityMod * stockMult * luckMult;

  if (pityOverride && d.rarity === pityOverride) {
    effectiveWeight *= pityBoostMultiplier ?? 10;
  }

  return { base, rarityMod, stockMult, luckMult, effectiveWeight };
}

/**
 * Decorates lean RouletteDrink docs preserving `weight` as the editable base weight
 * and exposing `effectiveWeight`, `rarityModifier`, `stockMultiplier`, `luckMultiplier`,
 * and `probability` (computed only across active drinks).
 */
export function decorateDrinksWithProbabilities(drinks, config, kpiScore = null) {
  const enriched = drinks.map((d) => {
    const { base, rarityMod, stockMult, luckMult, effectiveWeight } = calcWeight(
      d,
      config,
      kpiScore,
      null
    );
    return {
      ...d,
      weight: base,
      baseWeight: base,
      rarityModifier: +rarityMod.toFixed(4),
      stockMultiplier: +stockMult.toFixed(4),
      luckMultiplier: +luckMult.toFixed(4),
      effectiveWeight: +effectiveWeight.toFixed(4),
    };
  });

  const totalEffective = enriched
    .filter((d) => d.active)
    .reduce((sum, d) => sum + d.effectiveWeight, 0);

  return enriched.map((d) => ({
    ...d,
    probability:
      d.active && totalEffective > 0
        ? +((d.effectiveWeight / totalEffective) * 100).toFixed(2)
        : 0,
  }));
}

async function fetchDecoratedPool({ activeOnly = false, withRecipes = false, kpiScore = null } = {}) {
  const filter = activeOnly ? { active: true, deleted: false } : {};
  const [drinks, config] = await Promise.all([
    RouletteDrink.find(filter)
      .populate("product", PRODUCT_SELECT)
      .select("-__v")
      .lean(),
    getRouletteConfig(),
  ]);

  let result = decorateDrinksWithProbabilities(drinks, config, kpiScore);
  if (withRecipes) {
    result = await attachRecipes(result);
  }
  return result;
}

/**
 * Pure helper to build MongoDB update for UserRouletteStats after a spin.
 * Uses explicit camelCase field map matching UserRouletteStats schema.
 */
export function buildUserStatsUpdate(userStats, wonRarity, pityOverride) {
  const wonIdx = RARITY_ORDER.indexOf(wonRarity);
  const safeWonIdx = wonIdx >= 0 ? wonIdx : 0;
  const safeRarity = RARITY_ORDER[safeWonIdx];
  const wonSuffix = RARITY_FIELD_SUFFIX[safeRarity];

  const $inc = {
    totalSpins: 1,
    [`prizesWon.${safeRarity.toLowerCase()}`]: 1,
  };

  const $set = {
    [`last${wonSuffix}At`]: new Date(),
  };

  for (let i = 0; i < RARITY_ORDER.length; i++) {
    const tier = RARITY_ORDER[i];
    const field = `spinsSince${RARITY_FIELD_SUFFIX[tier]}`;
    if (i <= safeWonIdx) {
      $set[field] = 0;
    } else {
      $inc[field] = 1;
    }
  }

  if (pityOverride && safeRarity === pityOverride) {
    $set.pityActive = false;
    $set.pityTargetRarity = null;
  }

  // Ensure missing legacy counters initialize cleanly
  void userStats;

  return { $inc, $set };
}

/* =========================================================
   GET ALL (admin) / PUBLIC (active only)
   ========================================================= */
export const getPublicRouletteDrinks = (req, res, next) => {
  req.query.activeOnly = "true";
  return getRouletteDrinks(req, res, next);
};

export const getRouletteDrinks = async (req, res) => {
  const { activeOnly, withRecipes } = req.query;
  const isActiveOnly = activeOnly === "true";
  const kpiScore = await getUserKpiScore(req.user?.id);

  const result = await fetchDecoratedPool({
    activeOnly: isActiveOnly,
    withRecipes: withRecipes === "true" || isActiveOnly,
    kpiScore,
  });

  return ok(res, result);
};

/* =========================================================
   CREATE
   ========================================================= */
export const createRouletteDrink = async (req, res) => {
  try {
    const { name, weight, color, category, price, product, rarity, pityThreshold, active } = req.body;

    if (product && !isValidId(product)) {
      return badRequest(res, "ID de producto inválido");
    }

    const existing = await RouletteDrink.collection.findOne({ name: name.toLowerCase() });
    if (existing) {
      if (existing.deleted) {
        await RouletteDrink.findByIdAndUpdate(
          existing._id,
          {
            $set: {
              weight,
              color,
              category,
              price,
              product: product || null,
              rarity: rarity || "COMMON",
              pityThreshold: pityThreshold ?? 0,
              deleted: false,
              active: active !== undefined ? active : true,
            },
          },
          { returnDocument: "after", runValidators: true }
        );
        const pool = await fetchDecoratedPool({ withRecipes: true });
        const restored = pool.find((d) => d._id.toString() === existing._id.toString());
        await createLog({
          type: "create",
          message: `Restaurado: "${restored?.name ?? name}" [${restored?.rarity ?? rarity ?? "COMMON"}]`,
          drinkId: existing._id,
          performedBy: req.user?.id,
          location: "desktop",
        });
        getIo()?.to("role:admin").emit("roulette:update", pool);
        return created(res, restored);
      }
      return res.status(409).json({ error: "Ya existe un trago con ese nombre en la ruleta." });
    }

    const drink = await RouletteDrink.create({
      name,
      weight,
      color,
      category,
      price,
      product: product || null,
      rarity: rarity || "COMMON",
      pityThreshold: pityThreshold ?? 0,
      active: active !== undefined ? active : true,
    });

    const pool = await fetchDecoratedPool({ withRecipes: true });
    const populated = pool.find((d) => d._id.toString() === drink._id.toString()) || drink;

    await createLog({
      type: "create",
      message: `Creado: "${drink.name}" [${drink.rarity}] (peso ${drink.weight})`,
      drinkId: drink._id,
      performedBy: req.user?.id,
      location: "desktop",
    });
    getIo()?.to("role:admin").emit("roulette:update", pool);
    return created(res, populated);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: "Ya existe un trago con ese nombre o producto vinculado." });
    }
    throw error;
  }
};

/* =========================================================
   UPDATE
   ========================================================= */
export const updateRouletteDrink = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) return badRequest(res, "ID inválido");

  const previous = await RouletteDrink.findById(id).lean();
  if (!previous) return notFound(res, "Trago no encontrado");

  if (req.body.active === false && previous.active) {
    const activeCount = await RouletteDrink.countDocuments({ active: true, deleted: false });
    if (activeCount <= 1) {
      return badRequest(res, "No puedes desactivar el último trago activo.");
    }
  }

  const drink = await RouletteDrink.findByIdAndUpdate(
    id,
    { $set: req.body },
    { returnDocument: "after", runValidators: true }
  );
  if (!drink) return notFound(res, "Trago no encontrado");

  const pool = await fetchDecoratedPool({ withRecipes: true });
  const decorated = pool.find((d) => d._id.toString() === id);

  const changes = [];
  if (req.body.rarity && req.body.rarity !== previous.rarity) {
    changes.push(`rareza ${previous.rarity} -> ${req.body.rarity}`);
  }
  if (req.body.weight !== undefined && req.body.weight !== previous.weight) {
    changes.push(`peso ${previous.weight} -> ${req.body.weight}`);
  }
  if (req.body.active !== undefined && req.body.active !== previous.active) {
    changes.push(req.body.active ? "activado" : "desactivado");
  }

  await createLog({
    type: req.body.active !== undefined && changes.length === 1 ? "toggle" : "update",
    message: changes.length
      ? `Actualizado "${drink.name}": ${changes.join(", ")}`
      : `Actualizado "${drink.name}"`,
    drinkId: drink._id,
    performedBy: req.user?.id,
    location: "desktop",
    meta: req.body,
  });

  getIo()?.to("role:admin").emit("roulette:update", pool);
  return ok(res, decorated ?? drink);
};

/* =========================================================
   DELETE (soft)
   ========================================================= */
export const deleteRouletteDrink = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) return badRequest(res, "ID inválido");

  const drink = await RouletteDrink.findById(id);
  if (!drink) return notFound(res, "Trago no encontrado");

  if (drink.active) {
    const activeCount = await RouletteDrink.countDocuments({ active: true, deleted: false });
    if (activeCount <= 1) return badRequest(res, "No podés eliminar el último trago activo.");
  }

  await RouletteDrink.findByIdAndUpdate(id, { $set: { deleted: true, active: false } });
  await createLog({
    type: "delete",
    message: `Eliminado: "${drink.name}"`,
    drinkId: drink._id,
    performedBy: req.user?.id,
    location: "desktop",
  });
  getIo()?.to("role:admin").emit("roulette:deleted", { id });
  return ok(res, { id, deleted: true });
};

/* =========================================================
   BATCH UPDATE
   ========================================================= */
export const batchUpdateRouletteDrinks = async (req, res) => {
  const { updates } = req.body;
  if (!Array.isArray(updates) || !updates.length) {
    return badRequest(res, "Updates array es requerido");
  }

  const operations = [];
  for (const item of updates) {
    const { id, ...raw } = item || {};
    if (!id || !isValidId(id)) {
      return badRequest(res, `ID inválido en batch update: ${id}`);
    }

    const sanitized = {};
    for (const [key, value] of Object.entries(raw)) {
      if (!ALLOWED_BATCH_FIELDS.has(key)) continue;
      if (key === "weight") {
        const w = Number(value);
        if (!Number.isFinite(w) || w < 1 || w > 1000) {
          return badRequest(res, `Peso inválido (${value}) para trago ${id}`);
        }
        sanitized.weight = Math.round(w);
      } else if (key === "rarity") {
        if (!RARITY_ORDER.includes(value)) {
          return badRequest(res, `Rareza inválida (${value}) para trago ${id}`);
        }
        sanitized.rarity = value;
      } else {
        sanitized[key] = value;
      }
    }

    if (Object.keys(sanitized).length > 0) {
      operations.push({
        updateOne: {
          filter: { _id: id, deleted: false },
          update: { $set: sanitized },
        },
      });
    }
  }

  if (!operations.length) {
    return badRequest(res, "No hay cambios válidos para aplicar");
  }

  const result = await RouletteDrink.bulkWrite(operations);
  const refreshed = await fetchDecoratedPool({ withRecipes: true });

  await createLog({
    type: "update",
    message: `Actualización masiva: ${operations.length} tragos modificados`,
    performedBy: req.user?.id,
    location: "desktop",
    meta: { count: operations.length, modifiedCount: result.modifiedCount },
  });

  getIo()?.to("role:admin").emit("roulette:update", refreshed);

  return ok(res, {
    success: true,
    modifiedCount: result.modifiedCount,
    matchedCount: result.matchedCount,
    drinks: refreshed,
  });
};

/* =========================================================
   SPIN — Pity + KPI + stock algorithm
   ========================================================= */
export const spinRoulette = async (req, res) => {
  const userId = req.user?.id;

  const drinks = await RouletteDrink.find({ active: true, deleted: false })
    .populate("product", PRODUCT_SELECT)
    .lean();

  if (!drinks.length) return badRequest(res, "No hay tragos activos en la ruleta");

  const available = drinks.filter((d) => {
    if (!d.product) return true;
    if (d.product.stock === undefined || d.product.stock === null) return true;
    return d.product.stock > 0;
  });

  if (!available.length) return badRequest(res, "Todos los tragos están agotados");

  const config   = await getRouletteConfig();
  const { pityThresholds } = config;
  const kpiScore = await getUserKpiScore(userId);

  let userStats    = null;
  let pityOverride = null;

  if (userId) {
    userStats = await UserRouletteStats.findOne({ user: userId });
    if (!userStats) userStats = await UserRouletteStats.create({ user: userId });

    if      (userStats.spinsSinceLegendary >= pityThresholds.LEGENDARY) pityOverride = "LEGENDARY";
    else if (userStats.spinsSinceEpic      >= pityThresholds.EPIC)      pityOverride = "EPIC";
    else if (userStats.spinsSinceRare      >= pityThresholds.RARE)      pityOverride = "RARE";
  }

  const weighted = available.map((d) => {
    const { base, rarityMod, stockMult, luckMult, effectiveWeight } = calcWeight(
      d, config, kpiScore, pityOverride
    );
    return {
      ...d,
      weight: base,
      baseWeight: base,
      rarityModifier: +rarityMod.toFixed(4),
      stockMultiplier: +stockMult.toFixed(4),
      luckMultiplier: +luckMult.toFixed(4),
      effectiveWeight,
      calculatedWeight: effectiveWeight,
    };
  });

  let selected;

  if (pityOverride) {
    const pool = weighted.filter((d) => d.rarity === pityOverride);
    if (pool.length) {
      const tw = pool.reduce((s, d) => s + d.calculatedWeight, 0);
      let r = Math.random() * tw;
      let acc = 0;
      for (const d of pool) {
        acc += d.calculatedWeight;
        if (r <= acc) { selected = d; break; }
      }
      if (!selected) selected = pool[pool.length - 1];
    }
  }

  if (!selected) {
    const tw = weighted.reduce((s, d) => s + d.calculatedWeight, 0);
    let r = Math.random() * tw;
    let acc = 0;
    selected = weighted[0];
    for (const d of weighted) {
      acc += d.calculatedWeight;
      if (r <= acc) { selected = d; break; }
    }
  }

  const totalWeightAll = weighted.reduce((s, d) => s + d.calculatedWeight, 0);
  const probability    = totalWeightAll ? +((selected.calculatedWeight / totalWeightAll) * 100).toFixed(2) : 0;

  const [enriched] = await attachRecipes([{ ...selected, probability }]);

  if (userId && userStats) {
    const updateDoc = buildUserStatsUpdate(userStats, selected.rarity, pityOverride);
    await UserRouletteStats.updateOne({ user: userId }, updateDoc);
  }

  RouletteDrink.updateOne(
    { _id: selected._id },
    { $inc: { totalSpins: 1, totalWins: 1 }, lastSelectedAt: new Date() }
  ).exec();

  const costValue =
    enriched.product?.cost ??
    enriched.recipe?.totalCost ??
    null;
  const priceValue =
    enriched.product?.dynamicPrice ??
    enriched.product?.price ??
    enriched.price ??
    null;

  await createLog({
    type:          "spin",
    message:       `[${selected.rarity}] "${selected.name}"${pityOverride ? ` (PITY: ${pityOverride})` : ""}`,
    drinkId:       selected._id,
    performedBy:   userId || null,
    userId:        userId || null,
    sessionId:     req.sessionID || null,
    deviceInfo:    { userAgent: req.get("user-agent"), ip: req.ip },
    resultDetails: {
      rarity:         selected.rarity,
      weight:         selected.calculatedWeight,
      probability,
      category:       selected.category,
      pityTriggered:  !!pityOverride,
      pityTarget:     pityOverride,
      kpiScore,
      stockMult:      selected.stockMultiplier,
      luckMult:       selected.luckMultiplier,
      cost:           typeof costValue === "number" ? costValue : undefined,
      price:          typeof priceValue === "number" ? priceValue : undefined,
    },
    location: userId ? "web" : "public",
  });

  const payload = {
    result: enriched,
    meta: {
      totalOptions: available.length,
      totalWeight:  +totalWeightAll.toFixed(4),
      rarity:       selected.rarity,
      pityTriggered: !!pityOverride,
      kpiScore,
    },
  };

  if (userId) getIo()?.to(`user:${userId}`).emit("roulette:result", payload);
  getIo()?.emit("roulette:spin", payload);
  if (selected.rarity === "LEGENDARY") {
    getIo()?.emit("roulette:jackpot_alert", {
      drinkName: selected.name,
      rarity:    selected.rarity,
      timestamp: Date.now(),
    });
    void createNotificationAndEmit({
      type: "success",
      category: "roulette",
      title: "Premio legendario en Ruleta",
      message: `Salió "${selected.name}" en el sorteo de la ruleta.`,
      priority: "high",
      link: "/roulette",
      meta: { drinkId: String(selected._id), rarity: selected.rarity, sound: true },
    });
  }
  getIo()?.to("role:admin").emit("roulette:admin:spin", { ...payload, userId });

  const RARITY_POINTS = { COMMON: 5, RARE: 15, EPIC: 40, LEGENDARY: 100 };
  let pointsEarned = 0;
  if (userId) {
    pointsEarned = RARITY_POINTS[selected.rarity] ?? 5;
    try {
      await addPoints(userId, pointsEarned, `Ruleta: ${selected.name} [${selected.rarity}]`, selected._id, "RouletteDrink");
    } catch (e) {
      console.warn("[points] addPoints failed in spin:", e.message);
    }
  }
  payload.meta.pointsEarned = pointsEarned;

  return ok(res, payload);
};

/* =========================================================
   SIMULATE — Monte Carlo
   ========================================================= */
export const simulateRoulette = async (req, res) => {
  const { iterations = 1000, kpiScore = null, customWeights, customRarities } = req.body;

  const N = Math.min(Math.max(Number(iterations), 100), 100_000);

  const [drinks, config] = await Promise.all([
    RouletteDrink.find({ active: true, deleted: false })
      .populate("product", "stock")
      .lean(),
    getRouletteConfig(),
  ]);

  if (!drinks.length) return badRequest(res, "No hay tragos activos");

  const parsedKpi = kpiScore === null || kpiScore === undefined ? null : Number(kpiScore);

  const weighted = drinks.map((d) => {
    const idStr = d._id.toString();
    const base = customWeights?.[idStr] ?? d.weight;
    const rarity = customRarities?.[idStr] ?? d.rarity;
    const { stockMult, luckMult, effectiveWeight } = calcWeight(
      { ...d, weight: base, rarity },
      config,
      parsedKpi,
      null
    );
    return {
      ...d,
      weight: base,
      rarity,
      stockMultiplier: +stockMult.toFixed(4),
      luckMultiplier: +luckMult.toFixed(4),
      calculatedWeight: effectiveWeight,
    };
  });

  const total = weighted.reduce((s, d) => s + d.calculatedWeight, 0);
  if (total <= 0) return badRequest(res, "Todos los tragos activos tienen peso efectivo 0");

  const wins = new Map(weighted.map((d) => [d._id.toString(), 0]));

  for (let i = 0; i < N; i++) {
    let r = Math.random() * total;
    let acc = 0;
    for (const d of weighted) {
      acc += d.calculatedWeight;
      if (r <= acc) {
        wins.set(d._id.toString(), (wins.get(d._id.toString()) || 0) + 1);
        break;
      }
    }
  }

  const items = weighted.map((d) => {
    const w = wins.get(d._id.toString()) || 0;
    const theo = total ? (d.calculatedWeight / total) * 100 : 0;
    const sim = (w / N) * 100;
    return {
      _id:                    d._id,
      name:                   d.name,
      rarity:                 d.rarity,
      category:               d.category,
      color:                  d.color,
      baseWeight:             d.weight,
      stockMultiplier:        d.stockMultiplier ?? 1,
      luckMultiplier:         d.luckMultiplier ?? 1,
      calculatedWeight:       +d.calculatedWeight.toFixed(4),
      theoreticalProbability: +theo.toFixed(2),
      simulatedWins:          w,
      simulatedProbability:   +sim.toFixed(2),
      deviation:              +(Math.abs(theo - sim)).toFixed(2),
    };
  });

  const rarityStats = {};
  for (const r of RARITY_ORDER) {
    const group = items.filter((i) => i.rarity === r);
    const theo = group.reduce((s, i) => s + i.theoreticalProbability, 0);
    const sim = group.reduce((s, i) => s + i.simulatedProbability, 0);
    const w = group.reduce((s, i) => s + i.simulatedWins, 0);
    rarityStats[r] = {
      theoretical: +theo.toFixed(2),
      simulated: +sim.toFixed(2),
      wins: w,
      deviation: +(Math.abs(theo - sim)).toFixed(2),
    };
  }

  const avgDev = items.reduce((s, i) => s + i.deviation, 0) / (items.length || 1);
  const chiSquare = items.reduce((sum, i) => {
    const expected = (i.theoreticalProbability / 100) * N;
    return expected > 0 ? sum + Math.pow(i.simulatedWins - expected, 2) / expected : sum;
  }, 0);

  const isStable = N >= 10_000
    ? chiSquare < items.length + 10
    : avgDev < 2.0;

  return ok(res, {
    iterations: N,
    kpiScoreSimulated: parsedKpi,
    items,
    rarityStats,
    audit: {
      averageDeviation: +avgDev.toFixed(3),
      chiSquare: +chiSquare.toFixed(2),
      isStatisticallyStable: isStable,
      recommendation: isStable
        ? "La distribución simulada coincide con la probabilidad teórica."
        : "Desviación elevada en esta muestra. Prueba aumentar iteraciones o ajustar pesos.",
    },
  });
};

/* =========================================================
   GET RECIPE FOR A ROULETTE DRINK
   ========================================================= */
export const getRoulettedrinkRecipe = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) return badRequest(res, "ID inválido");

  const rd = await RouletteDrink.findById(id).populate("product", "recipeId name image").lean();
  if (!rd) return notFound(res, "Trago no encontrado");

  if (!rd.product?.recipeId) return ok(res, null);

  const recipe = await Recipe.findById(rd.product.recipeId)
    .populate("ingredients.inventoryItem", "name unit")
    .populate("specifications.glassware", "name")
    .populate("specifications.ice", "name")
    .lean();

  if (!recipe) return ok(res, null);

  return ok(res, {
    ...recipe,
    product: { _id: rd.product._id, name: rd.product.name, image: rd.product.image },
  });
};
