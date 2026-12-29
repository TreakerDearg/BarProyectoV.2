import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import RouletteConfig from "../models/RouletteConfig.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CONFIG_PATH = path.join(__dirname, "../config/rouletteConfig.json");

export const DEFAULT_ROULETTE_CONFIG = {
  pityThresholds: {
    RARE: 10,
    EPIC: 25,
    LEGENDARY: 50,
  },
  pityBoostMultiplier: 10,
  rarityModifiers: {
    COMMON: 1.0,
    RARE: 0.5,
    EPIC: 0.2,
    LEGENDARY: 0.05,
  },
  kpiMinScore: 80,
  kpiMaxMultiplier: 1.2,
};

let cachedConfig = null;
let cacheExpiresAt = 0;
const CACHE_TTL_MS = 60 * 1000;

export const normalizeRouletteConfig = (raw = {}) => {
  const toPositive = (value, fallback, min = 0.01) => {
    const n = Number(value);
    return Number.isFinite(n) && n >= min ? n : fallback;
  };
  const toInt = (value, fallback, min = 1) => {
    const n = Math.round(Number(value));
    return Number.isFinite(n) && n >= min ? n : fallback;
  };

  return {
    pityThresholds: {
      RARE: toInt(raw?.pityThresholds?.RARE, DEFAULT_ROULETTE_CONFIG.pityThresholds.RARE, 1),
      EPIC: toInt(raw?.pityThresholds?.EPIC, DEFAULT_ROULETTE_CONFIG.pityThresholds.EPIC, 1),
      LEGENDARY: toInt(raw?.pityThresholds?.LEGENDARY, DEFAULT_ROULETTE_CONFIG.pityThresholds.LEGENDARY, 1),
    },
    pityBoostMultiplier: toPositive(raw?.pityBoostMultiplier, DEFAULT_ROULETTE_CONFIG.pityBoostMultiplier, 1),
    rarityModifiers: {
      COMMON: toPositive(raw?.rarityModifiers?.COMMON, DEFAULT_ROULETTE_CONFIG.rarityModifiers.COMMON, 0.01),
      RARE: toPositive(raw?.rarityModifiers?.RARE, DEFAULT_ROULETTE_CONFIG.rarityModifiers.RARE, 0.01),
      EPIC: toPositive(raw?.rarityModifiers?.EPIC, DEFAULT_ROULETTE_CONFIG.rarityModifiers.EPIC, 0.01),
      LEGENDARY: toPositive(raw?.rarityModifiers?.LEGENDARY, DEFAULT_ROULETTE_CONFIG.rarityModifiers.LEGENDARY, 0.01),
    },
    kpiMinScore: Math.min(100, toPositive(raw?.kpiMinScore, DEFAULT_ROULETTE_CONFIG.kpiMinScore, 0)),
    kpiMaxMultiplier: Math.min(5, toPositive(raw?.kpiMaxMultiplier, DEFAULT_ROULETTE_CONFIG.kpiMaxMultiplier, 1)),
  };
};

const readLegacyJson = () => {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
      return normalizeRouletteConfig(parsed);
    }
  } catch (error) {
    console.error("Error reading legacy roulette config JSON:", error);
  }
  return normalizeRouletteConfig(DEFAULT_ROULETTE_CONFIG);
};

export const getRouletteConfig = async () => {
  const now = Date.now();
  if (cachedConfig && now < cacheExpiresAt) {
    return cachedConfig;
  }

  if (mongoose.connection.readyState === 1) {
    try {
      let doc = await RouletteConfig.findOne({ key: "default" }).lean();
      if (!doc) {
        const seed = readLegacyJson();
        doc = await RouletteConfig.findOneAndUpdate(
          { key: "default" },
          { $setOnInsert: { key: "default", ...seed } },
          { upsert: true, returnDocument: "after" }
        ).lean();
      }
      const normalized = normalizeRouletteConfig(doc);
      cachedConfig = normalized;
      cacheExpiresAt = now + CACHE_TTL_MS;
      return normalized;
    } catch (error) {
      console.error("Error loading roulette config from MongoDB:", error);
    }
  }

  const fallback = readLegacyJson();
  cachedConfig = fallback;
  cacheExpiresAt = now + 5000;
  return fallback;
};

export const saveRouletteConfig = async (config) => {
  const normalized = normalizeRouletteConfig(config);

  try {
    if (mongoose.connection.readyState === 1) {
      await RouletteConfig.findOneAndUpdate(
        { key: "default" },
        { $set: normalized },
        { upsert: true, returnDocument: "after", runValidators: true }
      );
    } else {
      const dir = path.dirname(CONFIG_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(CONFIG_PATH, JSON.stringify(normalized, null, 2), "utf8");
    }

    cachedConfig = normalized;
    cacheExpiresAt = Date.now() + CACHE_TTL_MS;
    return normalized;
  } catch (error) {
    console.error("Error saving roulette config:", error);
    return null;
  }
};
