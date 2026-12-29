import type { Recipe } from "../types/recipe";
import type { InventoryItem } from "../../inventory/types/inventory";
import type { Product } from "../../../types/product";

export const UNIT_CONVERSION: Record<string, number> = {
  ml: 1,
  l: 1000,
  g: 1,
  kg: 1000,
  oz: 29.5735,
  unit: 1,
  portion: 1,
};

export function formatRecipeMoney(value: number | undefined | null): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "$0";
  return `$${Math.round(num).toLocaleString("es-AR")}`;
}

export function formatNaturalName(raw?: string | null): string {
  if (!raw) return "";
  const cleaned = raw.trim().replace(/\s+/g, " ");
  if (!cleaned) return "";
  const small = new Set(["de", "del", "la", "las", "el", "los", "y", "e", "o", "u", "con", "sin", "en"]);
  return cleaned
    .split(" ")
    .map((w, i) => {
      const lower = w.toLowerCase();
      if (i > 0 && small.has(lower)) return lower;
      if (w === "&") return "&";
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

export function getRecipeProductRefId(recipe: Recipe): string {
  const p = recipe.product as unknown;
  if (!p) return "";
  if (typeof p === "string") return p;
  if (typeof p === "object" && "_id" in p) {
    return String((p as { _id?: unknown })._id ?? "");
  }
  return "";
}

export function getRecipeDisplayName(recipe: Recipe): string {
  const prod = recipe.product as { name?: string } | string | undefined;
  const prodName = typeof prod === "object" ? prod?.name : undefined;
  const base = prodName || recipe.name || "Receta sin nombre";
  const formatted = formatNaturalName(base);
  if (recipe.variantName && !recipe.isPrimary) {
    return `${formatted} (${formatNaturalName(recipe.variantName)})`;
  }
  return formatted;
}

export function getRecipeSalePrice(
  recipe: Recipe,
  productsById?: Map<string, Product>
): number {
  if (typeof recipe.newPrice === "number" && recipe.newPrice > 0) {
    return recipe.newPrice;
  }
  const prod = recipe.product as { _id?: string; price?: number } | string | undefined;
  if (typeof prod === "object" && typeof prod?.price === "number" && prod.price > 0) {
    return prod.price;
  }
  const pid = getRecipeProductRefId(recipe);
  const fullProd = pid ? productsById?.get(pid) : undefined;
  return Number(fullProd?.price ?? 0);
}

export function getRecipeImage(
  recipe: Recipe,
  productsById?: Map<string, Product>
): string {
  if (recipe.image) return recipe.image;
  const pid = getRecipeProductRefId(recipe);
  return pid ? productsById?.get(pid)?.image || "" : "";
}

export function getIngredientInventoryId(ing: { inventoryItem?: unknown }): string {
  const ref = ing.inventoryItem;
  if (!ref) return "";
  if (typeof ref === "string") return ref;
  if (typeof ref === "object" && "_id" in ref) {
    return String((ref as { _id?: unknown })._id ?? "");
  }
  return "";
}

export function getIngredientDisplayName(
  ing: { inventoryItem?: unknown },
  inventoryMap: Map<string, InventoryItem>
): string {
  const ref = ing.inventoryItem;
  if (ref && typeof ref === "object" && "name" in ref) {
    const n = (ref as { name?: string }).name;
    if (n) return n;
  }
  const id = getIngredientInventoryId(ing);
  return (id ? inventoryMap.get(id)?.name : undefined) || "Insumo";
}

export function computeIngredientCost(
  ing: { inventoryItem?: unknown; quantity?: number; unit?: string },
  inventoryMap: Map<string, InventoryItem>
): number {
  const ref = ing.inventoryItem as { _id?: string; cost?: number; unit?: string } | string | undefined;
  const id = getIngredientInventoryId(ing);
  const inv = (id ? inventoryMap.get(id) : undefined) || (typeof ref === "object" ? ref : undefined);
  if (!inv) return 0;

  const cost = Number(inv.cost ?? 0);
  const invUnitFactor = UNIT_CONVERSION[inv.unit || "unit"] || 1;
  const recUnitFactor = UNIT_CONVERSION[ing.unit || "unit"] || 1;
  const qty = Number(ing.quantity ?? 0);
  if (qty <= 0 || cost <= 0) return 0;

  return (cost / invUnitFactor) * qty * recUnitFactor;
}

export function computeRecipeTotalCost(
  recipe: { ingredients?: { inventoryItem?: unknown; quantity?: number; unit?: string }[]; totalCost?: number },
  inventoryMap: Map<string, InventoryItem>
): number {
  if (Array.isArray(recipe.ingredients) && recipe.ingredients.length > 0 && inventoryMap.size > 0) {
    const sum = recipe.ingredients.reduce(
      (acc, ing) => acc + computeIngredientCost(ing, inventoryMap),
      0
    );
    if (sum > 0) return Math.round(sum * 100) / 100;
  }
  return Number(recipe.totalCost ?? 0);
}

export function computeRecipeMargin(cost: number, salePrice: number): {
  marginPct: number | null;
  costPct: number | null;
  profit: number;
} {
  if (salePrice <= 0) {
    return { marginPct: null, costPct: null, profit: 0 };
  }
  const profit = salePrice - cost;
  return {
    marginPct: Math.round((profit / salePrice) * 100),
    costPct: Math.round((cost / salePrice) * 100),
    profit,
  };
}

export function getMarginToneClass(margin: number | null): string {
  if (margin === null) return "text-[var(--dash-text-muted)]";
  if (margin >= 60) return "text-[var(--dash-success-text)]";
  if (margin >= 40) return "text-[var(--dash-gold-text)]";
  return "text-[var(--dash-danger-text)]";
}

export function getRecipeTotalSeconds(recipe: { steps?: { time?: number }[] }): number {
  if (!Array.isArray(recipe.steps)) return 0;
  return recipe.steps.reduce((acc, s) => acc + Number(s.time ?? 30), 0);
}

export function formatSecondsCompact(sec: number): string {
  if (!sec || sec <= 0) return "0 s";
  if (sec < 60) return `${sec} s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return s > 0 ? `${m}m ${s}s` : `${m} min`;
}
