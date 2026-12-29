export type SpinPhase =
  | "idle"
  | "launching"
  | "spinning"
  | "revealing"
  | "landing"
  | "revealed";

export type RouletteTab = "stage" | "calibrate" | "pool" | "audit";

export type RouletteCategory =
  | "clasico"
  | "autor"
  | "sin alcohol"
  | "shot"
  | "premium"
  | "general";

export type RouletteRarity = "COMMON" | "RARE" | "EPIC" | "LEGENDARY";

export interface RecipeIngredient {
  name: string;
  quantity: number;
  unit: string;
}

export interface RecipeStep {
  stepNumber: number;
  instruction: string;
  time?: number;
}

export interface DrinkRecipe {
  _id: string;
  method?: string;
  drinkStyle?: "author" | "classic";
  totalCost?: number;
  steps?: RecipeStep[];
  ingredients: RecipeIngredient[];
}

export interface LinkedProduct {
  _id: string;
  name: string;
  type?: string;
  category?: string;
  drinkStyle?: string;
  available?: boolean;
  isActiveForPOS?: boolean;
  stock?: number;
  image?: string;
  price?: number;
  cost?: number;
  description?: string;
  dynamicPrice?: number;
  recipeId?: string;
}

export interface RouletteDrink {
  _id: string;

  name: string;
  category: RouletteCategory;
  rarity: RouletteRarity;

  /** Editable base weight stored in MongoDB (1..1000) */
  weight: number;
  baseWeight?: number;
  rarityModifier?: number;
  stockMultiplier?: number;
  luckMultiplier?: number;
  effectiveWeight?: number;
  probability?: number;
  pityThreshold?: number;

  active: boolean;
  color: string;

  price?: number;

  product?: LinkedProduct | string | null;

  /** Receta adjuntada por el backend al listar */
  recipe?: DrinkRecipe | null;

  totalSpins?: number;
  totalWins?: number;
  lastSelectedAt?: string;

  createdAt?: string;
  updatedAt?: string;
}

export interface RouletteSpinResult {
  result: RouletteDrink;
  meta: {
    totalOptions: number;
    totalWeight: number;
    rarity: RouletteRarity;
    pityTriggered: boolean;
    kpiScore?: number | null;
    pointsEarned?: number;
  };
}

export interface RouletteLogEntry {
  _id: string;
  type: "create" | "update" | "delete" | "toggle" | "spin" | "system";
  message: string;
  drinkId?: { _id: string; name: string; category?: string; rarity?: RouletteRarity } | string | null;
  performedBy?: { _id: string; name: string; role?: string } | string | null;
  userId?: { _id: string; name: string; role?: string } | string | null;
  resultDetails?: {
    rarity?: string;
    weight?: number;
    probability?: number;
    category?: string;
    pityTriggered?: boolean;
    pityTarget?: string | null;
    kpiScore?: number | null;
    stockMult?: number;
    luckMult?: number;
    cost?: number;
    price?: number;
  } | null;
  location?: "web" | "desktop" | "public" | "api" | "system";
  meta?: Record<string, unknown>;
  createdAt: string;
}

export interface RouletteConfig {
  pityThresholds: {
    RARE: number;
    EPIC: number;
    LEGENDARY: number;
  };
  pityBoostMultiplier: number;
  rarityModifiers: {
    COMMON: number;
    RARE: number;
    EPIC: number;
    LEGENDARY: number;
  };
  kpiMinScore: number;
  kpiMaxMultiplier: number;
}

export interface RedeemTicketResponse {
  valid: boolean;
  drink: {
    id: string;
    name: string;
    rarity: RouletteRarity;
  };
}
