import UserRouletteStats from "../models/UserRouletteStats.js";
import User from "../models/User.js";
import { getRouletteConfig, saveRouletteConfig } from "../utils/rouletteConfig.js";
import { computeKpiScore } from "./roulette.controller.js";
import { ok, badRequest } from "../utils/response.js";
import { getIo } from "../utils/socketEvents.js";
import { createLog } from "./rouletteLog.controller.js";

/* =========================================================
   GET ALL EMPLOYEES ROULETTE STATS (Pity Tracker Dashboard)
   ========================================================= */
export const getAllUserRouletteStats = async (req, res) => {
  const [employees, statsList, config] = await Promise.all([
    User.find({
      isEmployee: true,
      isActive: true,
      deletedAt: null,
    })
      .select("name email role shift performance compliance")
      .lean(),
    UserRouletteStats.find({}).lean(),
    getRouletteConfig(),
  ]);

  const statsMap = new Map(statsList.map((s) => [s.user.toString(), s]));

  const result = employees.map((emp) => {
    const stats = statsMap.get(emp._id.toString()) || {
      totalSpins: 0,
      spinsSinceCommon: 0,
      spinsSinceRare: 0,
      spinsSinceEpic: 0,
      spinsSinceLegendary: 0,
      prizesWon: { common: 0, rare: 0, epic: 0, legendary: 0 },
      pityActive: false,
      pityTargetRarity: null,
    };

    const kpiScore = computeKpiScore(emp);
    const hasLuckBuff = typeof kpiScore === "number" && kpiScore >= config.kpiMinScore;
    const luckMultiplier = hasLuckBuff
      ? 1.0 + Math.min((kpiScore - config.kpiMinScore) / 100, config.kpiMaxMultiplier - 1)
      : 1.0;

    return {
      user: {
        id: emp._id,
        name: emp.name,
        email: emp.email,
        role: emp.role,
        shift: emp.shift,
        kpiScore,
        hasLuckBuff,
        luckMultiplier: +luckMultiplier.toFixed(2),
      },
      stats: {
        ...stats,
        nextRarePity: Math.max(0, config.pityThresholds.RARE - (stats.spinsSinceRare || 0)),
        nextEpicPity: Math.max(0, config.pityThresholds.EPIC - (stats.spinsSinceEpic || 0)),
        nextLegendaryPity: Math.max(0, config.pityThresholds.LEGENDARY - (stats.spinsSinceLegendary || 0)),
      },
    };
  });

  return ok(res, result);
};

/* =========================================================
   GET MY ROULETTE STATS
   ========================================================= */
export const getMyRouletteStats = async (req, res) => {
  const userId = req.user?.id;
  if (!userId) {
    return badRequest(res, "Usuario no autenticado");
  }

  let stats = await UserRouletteStats.findOne({ user: userId });
  if (!stats) {
    stats = await UserRouletteStats.create({ user: userId });
  }

  const [user, config] = await Promise.all([
    User.findById(userId).select("performance compliance").lean(),
    getRouletteConfig(),
  ]);

  const kpiScore = computeKpiScore(user);
  const hasLuckBuff = typeof kpiScore === "number" && kpiScore >= config.kpiMinScore;
  const luckMultiplier = hasLuckBuff
    ? 1.0 + Math.min((kpiScore - config.kpiMinScore) / 100, config.kpiMaxMultiplier - 1)
    : 1.0;

  return ok(res, {
    ...stats.toObject(),
    kpiScore,
    hasLuckBuff,
    luckMultiplier: +luckMultiplier.toFixed(2),
    config: {
      pityThresholds: config.pityThresholds,
      pityBoostMultiplier: config.pityBoostMultiplier,
      rarityModifiers: config.rarityModifiers,
    },
    nextRarePity: Math.max(0, config.pityThresholds.RARE - (stats.spinsSinceRare || 0)),
    nextEpicPity: Math.max(0, config.pityThresholds.EPIC - (stats.spinsSinceEpic || 0)),
    nextLegendaryPity: Math.max(0, config.pityThresholds.LEGENDARY - (stats.spinsSinceLegendary || 0)),
  });
};

/* =========================================================
   GET ROULETTE CONFIG (MongoDB-backed)
   ========================================================= */
export const getRouletteConfigEndpoint = async (req, res) => {
  const config = await getRouletteConfig();
  return ok(res, config);
};

/* =========================================================
   UPDATE ROULETTE CONFIG (MongoDB-backed)
   ========================================================= */
export const updateRouletteConfigEndpoint = async (req, res) => {
  const newConfig = req.body;

  if (!newConfig?.pityThresholds || typeof newConfig.pityThresholds !== "object") {
    return badRequest(res, "Se requieren los umbrales de Pity (pityThresholds)");
  }
  const { RARE, EPIC, LEGENDARY } = newConfig.pityThresholds;
  if (
    !Number.isFinite(Number(RARE)) ||
    !Number.isFinite(Number(EPIC)) ||
    !Number.isFinite(Number(LEGENDARY))
  ) {
    return badRequest(res, "Los umbrales de Pity deben ser números válidos");
  }

  if (!Number.isFinite(Number(newConfig.pityBoostMultiplier)) || Number(newConfig.pityBoostMultiplier) <= 0) {
    return badRequest(res, "El multiplicador de Pity debe ser un número positivo");
  }

  const saved = await saveRouletteConfig(newConfig);
  if (!saved) {
    return badRequest(res, "Error al guardar la configuración");
  }

  await createLog({
    type: "update",
    message: `Reglas actualizadas (Pity: ${saved.pityThresholds.RARE}/${saved.pityThresholds.EPIC}/${saved.pityThresholds.LEGENDARY}, boost x${saved.pityBoostMultiplier})`,
    performedBy: req.user?.id,
    location: "desktop",
    meta: saved,
  });

  getIo()?.emit("roulette:config:update", saved);

  return ok(res, saved, "Configuración de ruleta actualizada con éxito");
};
