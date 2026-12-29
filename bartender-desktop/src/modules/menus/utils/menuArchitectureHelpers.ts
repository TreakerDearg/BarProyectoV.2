import type { Menu } from "../../../types/menu";
import type { Product } from "../../../types/product";
import type { Recipe } from "../../recipes/types/recipe";
import type { InventoryItem } from "../../inventory/types/inventory";
import type { Promotion } from "../../promotions/types/promotion";

export type StockBadgeStatus = "ok" | "low" | "out" | "no-recipe";

export function formatMenuPrice(value: number | undefined | null): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "$0";
  return `$${Math.round(num).toLocaleString("es-AR")}`;
}

export function formatNaturalLabel(raw?: string | null): string {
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

export function extractProductRefId(ref: unknown): string {
  if (!ref) return "";
  if (typeof ref === "string") return ref;
  if (typeof ref === "object" && "_id" in ref) {
    const id = (ref as { _id?: unknown })._id;
    return id ? String(id) : "";
  }
  return "";
}

export function buildRecipesByProductMap(recipes: Recipe[]): Map<string, Recipe> {
  const map = new Map<string, Recipe>();
  for (const recipe of recipes) {
    const pid = extractProductRefId(recipe.product);
    if (pid) map.set(pid, recipe);
  }
  return map;
}

export function buildInventoryMap(items: InventoryItem[]): Map<string, InventoryItem> {
  const map = new Map<string, InventoryItem>();
  for (const item of items) {
    if (item._id) map.set(String(item._id), item);
  }
  return map;
}

export function getProductStockBadge(
  product: Product,
  recipesByProduct: Map<string, Recipe>,
  inventoryMap: Map<string, InventoryItem>
): { status: StockBadgeStatus; label: string } {
  const pid = product._id ? String(product._id) : "";
  const recipe = pid ? recipesByProduct.get(pid) : undefined;
  const hasLinkedRecipe = Boolean(recipe || product.hasRecipe || product.recipeId);

  if (!hasLinkedRecipe) {
    return { status: "no-recipe", label: "Sin receta" };
  }

  const ingredients = recipe?.ingredients ?? [];
  if (ingredients.length === 0 || inventoryMap.size === 0) {
    return { status: "ok", label: "Receta OK" };
  }

  let hasLow = false;
  for (const ing of ingredients) {
    const invId = extractProductRefId(
      (ing as { inventoryItem?: unknown }).inventoryItem
    );
    const inv = invId ? inventoryMap.get(invId) : undefined;
    if (!inv) continue;
    const stock = Number(inv.stock ?? 0);
    const required = Number(ing.quantity ?? 0);
    const minStock = Number(inv.minStock ?? 0);
    if (stock <= 0 || stock < required) {
      return { status: "out", label: "Sin stock" };
    }
    if (minStock > 0 && stock <= minStock) {
      hasLow = true;
    }
  }

  return hasLow
    ? { status: "low", label: "Stock bajo" }
    : { status: "ok", label: "Stock OK" };
}

export function getMenuProductIds(menu: Menu): string[] {
  const ids = new Set<string>();
  for (const cat of menu.categories ?? []) {
    for (const entry of cat.products ?? []) {
      const id = extractProductRefId(entry.product);
      if (id) ids.add(id);
    }
  }
  return Array.from(ids);
}

export function computeMenuRecipeCoverage(
  menu: Menu,
  recipesByProduct: Map<string, Recipe>,
  productsById: Map<string, Product>
): { linked: number; total: number; percent: number } {
  const ids = getMenuProductIds(menu);
  if (ids.length === 0) return { linked: 0, total: 0, percent: 0 };

  let linked = 0;
  for (const id of ids) {
    const product = productsById.get(id);
    if (recipesByProduct.has(id) || product?.hasRecipe || product?.recipeId) {
      linked += 1;
    }
  }
  return {
    linked,
    total: ids.length,
    percent: Math.round((linked / ids.length) * 100),
  };
}

export function getMenuActivePromos(
  menu: Menu,
  promotions: Promotion[],
  productsById: Map<string, Product>
): Promotion[] {
  const ids = getMenuProductIds(menu);
  const categorySet = new Set<string>();
  for (const cat of menu.categories ?? []) {
    if (cat.name) categorySet.add(cat.name.trim().toLowerCase());
  }
  for (const id of ids) {
    const prod = productsById.get(id);
    if (prod?.category) categorySet.add(prod.category.trim().toLowerCase());
  }
  const idSet = new Set(ids);
  const now = new Date();

  return promotions.filter((p) => {
    if (!p.isActive) return false;
    const start = p.schedule?.startDate ? new Date(p.schedule.startDate) : null;
    const end = p.schedule?.endDate ? new Date(p.schedule.endDate) : null;
    if (start && start > now) return false;
    if (end && end < now) return false;

    const prodMatch = (p.applicableProducts ?? []).some((ref) =>
      idSet.has(extractProductRefId(ref))
    );
    const catMatch = (p.applicableCategories ?? []).some((c) =>
      categorySet.has(c.trim().toLowerCase())
    );
    const appliesAll =
      (p.applicableProducts?.length ?? 0) === 0 &&
      (p.applicableCategories?.length ?? 0) === 0;

    return prodMatch || catMatch || appliesAll;
  });
}

export function computeMenuSystemHealth(
  menus: Menu[],
  products: Product[],
  recipes: Recipe[],
  inventory: InventoryItem[]
) {
  const recipesByProduct = buildRecipesByProductMap(recipes);
  const inventoryMap = buildInventoryMap(inventory);
  const productsById = new Map<string, Product>();
  for (const p of products) {
    if (p._id) productsById.set(String(p._id), p);
  }

  const allMenuProductIds = new Set<string>();
  for (const m of menus) {
    for (const id of getMenuProductIds(m)) allMenuProductIds.add(id);
  }

  let linkedInMenus = 0;
  let stockOkCount = 0;
  for (const id of allMenuProductIds) {
    const prod = productsById.get(id);
    if (recipesByProduct.has(id) || prod?.hasRecipe || prod?.recipeId) {
      linkedInMenus += 1;
    }
    if (prod) {
      const badge = getProductStockBadge(prod, recipesByProduct, inventoryMap);
      if (badge.status === "ok" || badge.status === "no-recipe") {
        stockOkCount += 1;
      }
    }
  }

  const invTotal = inventory.length;
  const invLow = inventory.filter(
    (i) => i.stock > 0 && i.minStock > 0 && i.stock <= i.minStock
  ).length;
  const invOut = inventory.filter((i) => i.stock <= 0).length;
  const invHealthyPct =
    invTotal > 0 ? Math.round(((invTotal - invOut) / invTotal) * 100) : 100;

  return {
    inventoryTotal: invTotal,
    inventoryLow: invLow,
    inventoryOut: invOut,
    inventoryHealthyPct: invHealthyPct,
    recipesTotal: recipes.length,
    productsTotal: products.length,
    menusTotal: menus.length,
    activeMenusCount: menus.filter((m) => m.active).length,
    totalMenuItems: allMenuProductIds.size,
    recipeCoveragePct:
      allMenuProductIds.size > 0
        ? Math.round((linkedInMenus / allMenuProductIds.size) * 100)
        : 0,
    stockReadyPct:
      allMenuProductIds.size > 0
        ? Math.round((stockOkCount / allMenuProductIds.size) * 100)
        : 100,
    recipesByProduct,
    inventoryMap,
    productsById,
  };
}
