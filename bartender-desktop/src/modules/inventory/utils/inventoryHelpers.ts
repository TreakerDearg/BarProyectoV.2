import type { InventoryItem } from "../types/inventory";

export type InventoryStockStatus = "empty" | "critical" | "low" | "optimal";

export function getStockStatus(item: InventoryItem): InventoryStockStatus {
  const stock = Number(item.stock ?? 0);
  const min = Number(item.minStock ?? 0);
  if (stock <= 0) return "empty";
  if (stock <= min) return "critical";
  if (stock <= min * 1.5) return "low";
  return "optimal";
}

export const STOCK_STATUS_META: Record<
  InventoryStockStatus,
  { label: string; badgeCls: string; barCls: string }
> = {
  empty: {
    label: "Sin stock",
    badgeCls:
      "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]",
    barCls: "bg-[var(--dash-danger)]",
  },
  critical: {
    label: "Crítico",
    badgeCls:
      "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]",
    barCls: "bg-[var(--dash-danger)]",
  },
  low: {
    label: "Bajo",
    badgeCls:
      "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]",
    barCls: "bg-[var(--dash-gold)]",
  },
  optimal: {
    label: "Óptimo",
    badgeCls:
      "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]",
    barCls: "bg-[var(--dash-success)]",
  },
};

export function getSuggestedRestockQty(item: InventoryItem): number {
  const stock = Math.max(0, Number(item.stock ?? 0));
  const min = Math.max(0, Number(item.minStock ?? 0));
  const max = Math.max(0, Number(item.maxStock ?? 0));
  const target = max > min ? max : min * 2;
  return Math.max(0, Math.ceil(target - stock));
}

export function getStockLevelPercent(item: InventoryItem): number {
  const stock = Math.max(0, Number(item.stock ?? 0));
  const min = Math.max(0, Number(item.minStock ?? 0));
  const max = Math.max(0, Number(item.maxStock ?? 0));
  const denom = max > min ? max : Math.max(min * 2, stock, 1);
  return Math.min(100, Math.round((stock / denom) * 100));
}

export function formatCurrency(value: number | undefined | null): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "$0";
  return `$${Math.round(num).toLocaleString("es-AR")}`;
}

export function formatInventoryQty(
  qty: number | undefined | null,
  unit?: string
): string {
  const num = Number(qty ?? 0);
  if (!Number.isFinite(num)) return `0 ${unit || "u"}`;
  const formatted = Number.isInteger(num)
    ? num.toLocaleString("es-AR")
    : num.toLocaleString("es-AR", { maximumFractionDigits: 1 });
  return `${formatted} ${unit || "u"}`;
}

export function getSectorLabel(sector?: string): string {
  if (sector === "bar") return "Barra";
  if (sector === "kitchen") return "Cocina";
  return "General";
}

export function getLocationLabel(location?: string): string {
  if (location === "bar") return "Barra";
  if (location === "kitchen") return "Cocina";
  return "Bodega / Almacén";
}

export function formatCategoryLabel(raw?: string): string {
  if (!raw) return "Sin categoría";
  const cleaned = raw.trim();
  if (!cleaned) return "Sin categoría";
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
}

export interface RecipeUsageRef {
  recipeId?: string;
  productName?: string;
  productPrice?: number;
  quantity?: number;
  unit?: string;
}

export function getRecipeUsages(item: InventoryItem): RecipeUsageRef[] {
  const raw = (item as InventoryItem & { usedInRecipes?: unknown }).usedInRecipes;
  return Array.isArray(raw) ? (raw as RecipeUsageRef[]) : [];
}

export function computeInventoryAnalytics(items: InventoryItem[]) {
  let empty = 0;
  let critical = 0;
  let low = 0;
  let optimal = 0;
  let totalValue = 0;
  let estimatedRestockCost = 0;

  const valueBySector: Record<string, number> = {
    bar: 0,
    kitchen: 0,
    general: 0,
  };
  const countBySector: Record<string, number> = {
    bar: 0,
    kitchen: 0,
    general: 0,
  };
  const categoryMap = new Map<string, { count: number; value: number }>();

  for (const item of items) {
    const status = getStockStatus(item);
    if (status === "empty") empty += 1;
    else if (status === "critical") critical += 1;
    else if (status === "low") low += 1;
    else optimal += 1;

    const stock = Math.max(0, Number(item.stock ?? 0));
    const cost = Math.max(0, Number(item.cost ?? 0));
    const value = stock * cost;
    totalValue += value;

    if (status !== "optimal") {
      estimatedRestockCost += getSuggestedRestockQty(item) * cost;
    }

    const sector =
      item.sector === "bar" || item.sector === "kitchen"
        ? item.sector
        : "general";
    valueBySector[sector] += value;
    countBySector[sector] += 1;

    const catKey = (item.category || "general").trim().toLowerCase();
    const existing = categoryMap.get(catKey) || { count: 0, value: 0 };
    existing.count += 1;
    existing.value += value;
    categoryMap.set(catKey, existing);
  }

  const categories = Array.from(categoryMap.entries())
    .map(([name, info]) => ({ name, ...info }))
    .sort((a, b) => b.count - a.count);

  const urgentByImpact = [...items]
    .filter((i) => getStockStatus(i) !== "optimal")
    .sort((a, b) => {
      const impDiff = getRecipeUsages(b).length - getRecipeUsages(a).length;
      if (impDiff !== 0) return impDiff;
      return Number(a.stock ?? 0) - Number(b.stock ?? 0);
    })
    .slice(0, 6);

  return {
    total: items.length,
    empty,
    critical,
    low,
    optimal,
    alertCount: empty + critical + low,
    totalValue,
    estimatedRestockCost,
    valueBySector,
    countBySector,
    categories,
    urgentByImpact,
  };
}
