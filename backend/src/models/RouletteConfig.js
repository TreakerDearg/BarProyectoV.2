import mongoose from "mongoose";

const rouletteConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "default",
      unique: true,
      immutable: true,
    },
    pityThresholds: {
      RARE: { type: Number, default: 10, min: 1, max: 500 },
      EPIC: { type: Number, default: 25, min: 1, max: 1000 },
      LEGENDARY: { type: Number, default: 50, min: 1, max: 2000 },
    },
    pityBoostMultiplier: {
      type: Number,
      default: 10,
      min: 1,
      max: 1000,
    },
    rarityModifiers: {
      COMMON: { type: Number, default: 1.0, min: 0.01, max: 10 },
      RARE: { type: Number, default: 0.5, min: 0.01, max: 10 },
      EPIC: { type: Number, default: 0.2, min: 0.01, max: 10 },
      LEGENDARY: { type: Number, default: 0.05, min: 0.01, max: 10 },
    },
    kpiMinScore: {
      type: Number,
      default: 80,
      min: 0,
      max: 100,
    },
    kpiMaxMultiplier: {
      type: Number,
      default: 1.2,
      min: 1,
      max: 5,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("RouletteConfig", rouletteConfigSchema);
