import type {
  LinkedProduct,
  RouletteCategory,
  RouletteConfig,
  RouletteDrink,
  RouletteRarity,
} from "../types/roulette";

export const RARITY_ORDER: RouletteRarity[] = ["COMMON", "RARE", "EPIC", "LEGENDARY"];

export const DEFAULT_CONFIG: RouletteConfig = {
  pityThresholds: { RARE: 10, EPIC: 25, LEGENDARY: 50 },
  pityBoostMultiplier: 10,
  rarityModifiers: { COMMON: 1.0, RARE: 0.5, EPIC: 0.2, LEGENDARY: 0.05 },
  kpiMinScore: 80,
  kpiMaxMultiplier: 1.2,
};

export interface RarityMeta {
  key: RouletteRarity;
  label: string;
  shortLabel: string;
  hex: string;
  slicePair: [string, string];
  textClass: string;
  bgClass: string;
  borderClass: string;
}

export const RARITY_META: Record<RouletteRarity, RarityMeta> = {
  COMMON: {
    key: "COMMON",
    label: "Común",
    shortLabel: "COM",
    hex: "#3B82F6",
    slicePair: ["#1E3A5F", "#2563EB"],
    textClass: "text-[#60A5FA]",
    bgClass: "bg-[#3B82F6]/15",
    borderClass: "border-[#3B82F6]/35",
  },
  RARE: {
    key: "RARE",
    label: "Raro",
    shortLabel: "RAR",
    hex: "#34D399",
    slicePair: ["#0B3B2B", "#059669"],
    textClass: "text-[var(--dash-success-text)]",
    bgClass: "bg-[var(--dash-success-tint)]",
    borderClass: "border-[var(--dash-success-border)]",
  },
  EPIC: {
    key: "EPIC",
    label: "Épico",
    shortLabel: "ÉPI",
    hex: "#A78BFA",
    slicePair: ["#2E1F54", "#7C3AED"],
    textClass: "text-[var(--dash-accent-text)]",
    bgClass: "bg-[var(--dash-accent-tint)]",
    borderClass: "border-[var(--dash-accent-border)]",
  },
  LEGENDARY: {
    key: "LEGENDARY",
    label: "Legendario",
    shortLabel: "LEG",
    hex: "#F0B429",
    slicePair: ["#543308", "#D99B16"],
    textClass: "text-[var(--dash-gold-text)]",
    bgClass: "bg-[var(--dash-gold-tint)]",
    borderClass: "border-[var(--dash-gold-border)]",
  },
};

export const CATEGORY_LABELS: Record<RouletteCategory, string> = {
  clasico: "Clásico",
  autor: "De autor",
  "sin alcohol": "Sin alcohol",
  shot: "Shot",
  premium: "Premium",
  general: "General",
};

export function getLinkedProduct(drink: RouletteDrink): LinkedProduct | null {
  return drink.product && typeof drink.product === "object" ? drink.product : null;
}

export function mapProductToCategory(product: {
  category?: string;
  drinkStyle?: string;
}): RouletteCategory {
  const cat = (product.category || "").toLowerCase();
  const style = (product.drinkStyle || "").toLowerCase();
  if (cat.includes("sin alcohol") || cat.includes("mocktail") || cat.includes("0%")) return "sin alcohol";
  if (cat.includes("shot")) return "shot";
  if (cat.includes("premium") || cat.includes("reserva") || cat.includes("whisky")) return "premium";
  if (cat.includes("autor") || style === "author") return "autor";
  if (cat.includes("clasic") || cat.includes("clásic") || style === "classic") return "clasico";
  return "general";
}

export function getDrinkUnitPrice(drink: RouletteDrink): number | null {
  const product = getLinkedProduct(drink);
  if (typeof product?.dynamicPrice === "number" && product.dynamicPrice > 0) return product.dynamicPrice;
  if (typeof product?.price === "number" && product.price > 0) return product.price;
  if (typeof drink.price === "number" && drink.price > 0) return drink.price;
  return null;
}

export function getDrinkUnitCost(drink: RouletteDrink): number | null {
  const product = getLinkedProduct(drink);
  if (typeof product?.cost === "number" && product.cost > 0) return product.cost;
  if (typeof drink.recipe?.totalCost === "number" && drink.recipe.totalCost > 0) {
    return drink.recipe.totalCost;
  }
  return null;
}

export function computeStockMultiplier(stock?: number | null): number {
  if (typeof stock !== "number") return 1.0;
  if (stock <= 0) return 0.0;
  if (stock < 5) return Math.pow(stock / 5, 1.5);
  if (stock > 15) return 1.0 + Math.min((stock - 15) * 0.03, 0.5);
  return 1.0;
}

export function enrichDrinksWithProbabilities(
  drinks: RouletteDrink[],
  config: RouletteConfig = DEFAULT_CONFIG
): RouletteDrink[] {
  const withEffective = drinks.map((d) => {
    const baseWeight = Number(d.baseWeight ?? d.weight) || 1;
    const rarityModifier = config.rarityModifiers[d.rarity] ?? 1.0;
    const product = getLinkedProduct(d);
    const stockMultiplier = computeStockMultiplier(product?.stock);
    const effectiveWeight = baseWeight * rarityModifier * stockMultiplier;

    return {
      ...d,
      weight: baseWeight,
      baseWeight,
      rarityModifier: +rarityModifier.toFixed(4),
      stockMultiplier: +stockMultiplier.toFixed(4),
      effectiveWeight: +effectiveWeight.toFixed(4),
    };
  });

  const totalEffective = withEffective
    .filter((d) => d.active)
    .reduce((sum, d) => sum + (d.effectiveWeight ?? 0), 0);

  return withEffective.map((d) => ({
    ...d,
    probability:
      d.active && totalEffective > 0
        ? +(((d.effectiveWeight ?? 0) / totalEffective) * 100).toFixed(2)
        : 0,
  }));
}

export interface ContiguousSlice extends RouletteDrink {
  startAngle: number;
  sliceAngle: number;
}

/**
 * Builds contiguous 0..360 degree slices based on effective probability.
 * Guarantees zero overlap and zero blank/black gaps.
 */
export function buildWheelSlices(drinks: RouletteDrink[]): ContiguousSlice[] {
  const active = drinks.filter((d) => d && d.active);
  const pool = active.length > 0 ? active : drinks.filter(Boolean);
  if (pool.length === 0) return [];

  const effectiveTotal = pool.reduce((sum, d) => sum + Math.max(d.effectiveWeight ?? d.weight ?? 1, 0), 0);
  const safeTotal = effectiveTotal > 0 ? effectiveTotal : pool.length;

  let cursor = 0;
  return pool.map((drink, index) => {
    const rawWeight = effectiveTotal > 0 ? Math.max(drink.effectiveWeight ?? drink.weight ?? 1, 0) : 1;
    const sliceAngle =
      index === pool.length - 1 ? Math.max(0, 360 - cursor) : (rawWeight / safeTotal) * 360;
    const startAngle = cursor;
    cursor += sliceAngle;
    return {
      ...drink,
      startAngle,
      sliceAngle,
    };
  });
}

/**
 * Calculates clockwise target angle so the winning slice lands under the top pointer (0 deg / 12 o'clock).
 */
export function calculateTargetAngleFromSlices(
  slices: ContiguousSlice[],
  winnerId: string
): number {
  const slice = slices.find((s) => s._id === winnerId);
  if (!slice) return 8 * 360;

  const center = slice.startAngle + slice.sliceAngle / 2;
  // Because polarToCartesian places 0 deg at 12 o'clock (top), rotating by (360 - center) aligns center to 0 deg.
  const baseOffset = (360 - (center % 360)) % 360;
  const fullRotations = 6 + Math.floor(Math.random() * 4);
  return fullRotations * 360 + baseOffset;
}

export interface RouletteEconomics {
  avgPourCost: number | null;
  avgPrice: number | null;
  expectedMarginPct: number | null;
  pricedCount: number;
  costedCount: number;
}

export function computeRouletteEconomics(drinks: RouletteDrink[]): RouletteEconomics {
  const active = drinks.filter((d) => d && d.active && (d.probability ?? 0) > 0);
  let costWeightSum = 0;
  let costWeighted = 0;
  let costedCount = 0;

  let priceWeightSum = 0;
  let priceWeighted = 0;
  let pricedCount = 0;

  let marginWeightSum = 0;
  let marginWeighted = 0;

  for (const d of active) {
    const prob = (d.probability ?? 0) / 100;
    const cost = getDrinkUnitCost(d);
    const price = getDrinkUnitPrice(d);

    if (cost !== null) {
      costWeighted += cost * prob;
      costWeightSum += prob;
      costedCount++;
    }
    if (price !== null) {
      priceWeighted += price * prob;
      priceWeightSum += prob;
      pricedCount++;
    }
    if (cost !== null && price !== null && price > 0) {
      marginWeighted += ((price - cost) / price) * 100 * prob;
      marginWeightSum += prob;
    }
  }

  return {
    avgPourCost: costWeightSum > 0 ? costWeighted / costWeightSum : null,
    avgPrice: priceWeightSum > 0 ? priceWeighted / priceWeightSum : null,
    expectedMarginPct: marginWeightSum > 0 ? marginWeighted / marginWeightSum : null,
    pricedCount,
    costedCount,
  };
}

export type PresetId = "happy-hour" | "push-stock" | "max-margin";

export interface PresetProjection {
  id: PresetId;
  title: string;
  subtitle: string;
  description: string;
  updates: Array<{ id: string; weight: number }>;
  projectedDrinks: RouletteDrink[];
}

export function buildPresetProjections(
  drinks: RouletteDrink[],
  config: RouletteConfig
): PresetProjection[] {
  const active = drinks.filter((d) => d && d.active);

  const equalUpdates = active.map((d) => {
    const mod = config.rarityModifiers[d.rarity] ?? 1;
    // Counteract rarity modifier slightly so equal preset truly balances final odds
    const weight = Math.max(1, Math.min(100, Math.round(20 / Math.max(mod, 0.2))));
    return { id: d._id, weight };
  });

  const stockUpdates = active.map((d) => {
    const product = getLinkedProduct(d);
    const stock = typeof product?.stock === "number" ? product.stock : null;
    if (stock === null) return { id: d._id, weight: 15 };
    if (stock <= 0) return { id: d._id, weight: 1 };
    const weight = Math.max(5, Math.min(95, Math.round(10 + stock * 2.5)));
    return { id: d._id, weight };
  });

  const marginScores = active.map((d) => {
    const price = getDrinkUnitPrice(d);
    const cost = getDrinkUnitCost(d);
    const marginAbs = price !== null && cost !== null ? price - cost : price ?? 0;
    return { id: d._id, score: marginAbs };
  });
  const sortedScores = [...marginScores].sort((a, b) => b.score - a.score);
  const marginUpdates = active.map((d) => {
    const rank = sortedScores.findIndex((s) => s.id === d._id);
    const n = sortedScores.length;
    const weight = n <= 1 ? 50 : Math.round(70 - ((70 - 10) / (n - 1)) * rank);
    return { id: d._id, weight };
  });

  const projectWith = (updates: Array<{ id: string; weight: number }>) => {
    const map = new Map(updates.map((u) => [u.id, u.weight]));
    return enrichDrinksWithProbabilities(
      active.map((d) => ({
        ...d,
        weight: map.get(d._id) ?? d.weight,
        baseWeight: map.get(d._id) ?? d.weight,
      })),
      config
    );
  };

  return [
    {
      id: "happy-hour",
      title: "Happy Hour",
      subtitle: "Probabilidades parejas",
      description: "Equilibra los pesos base para que todos los tragos activos tengan chances similares.",
      updates: equalUpdates,
      projectedDrinks: projectWith(equalUpdates),
    },
    {
      id: "push-stock",
      title: "Empujar stock",
      subtitle: "Prioriza mayor existencia",
      description: "Sube el peso de productos con mayor stock disponible en inventario y frena los escasos.",
      updates: stockUpdates,
      projectedDrinks: projectWith(stockUpdates),
    },
    {
      id: "max-margin",
      title: "Mayor margen",
      subtitle: "Prioriza rentabilidad real",
      description: "Asigna pesos más altos a los tragos con mejor diferencia entre precio de venta y costo.",
      updates: marginUpdates,
      projectedDrinks: projectWith(marginUpdates),
    },
  ];
}

export function formatCurrencyAR(value: number | null | undefined): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return "Sin dato";
  return `$${Math.round(value).toLocaleString("es-AR")}`;
}

export function formatShortLabel(name: string, sliceAngle: number): string {
  const upper = name.trim().toUpperCase();
  const maxChars = sliceAngle >= 55 ? 16 : sliceAngle >= 34 ? 12 : sliceAngle >= 18 ? 8 : 5;
  if (upper.length <= maxChars) return upper;
  return `${upper.slice(0, maxChars - 1).trimEnd()}.`;
}
