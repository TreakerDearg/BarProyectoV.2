import { AlertTriangle, TrendingUp, UtensilsCrossed, Wine } from "lucide-react";
import type { Recipe } from "../../types/recipe";
import type { InventoryItem } from "../../../inventory/types/inventory";
import type { Product } from "../../../../types/product";
import {
  computeRecipeMargin,
  computeRecipeTotalCost,
  formatNaturalName,
  formatRecipeMoney,
  getMarginToneClass,
  getRecipeDisplayName,
  getRecipeSalePrice,
} from "../../utils/recipeViewHelpers";

interface RecipesCostControlPanelProps {
  recipes: Recipe[];
  inventoryMap: Map<string, InventoryItem>;
  productsById: Map<string, Product>;
  onOpenDesigner: (recipe: Recipe) => void;
}

export default function RecipesCostControlPanel({
  recipes,
  inventoryMap,
  productsById,
  onOpenDesigner,
}: RecipesCostControlPanelProps) {
  const enriched = recipes.map((recipe) => {
    const cost = computeRecipeTotalCost(recipe, inventoryMap);
    const sale = getRecipeSalePrice(recipe, productsById);
    const { marginPct, costPct } = computeRecipeMargin(cost, sale);
    return { recipe, cost, sale, marginPct, costPct };
  });

  const drinks = enriched.filter((e) => e.recipe.type === "drink" && e.costPct !== null);
  const foods = enriched.filter((e) => e.recipe.type === "food" && e.costPct !== null);
  const withMargin = enriched.filter((e) => e.marginPct !== null);

  const avgDrinkCost =
    drinks.length > 0
      ? Math.round(drinks.reduce((a, b) => a + (b.costPct ?? 0), 0) / drinks.length)
      : 0;
  const avgFoodCost =
    foods.length > 0
      ? Math.round(foods.reduce((a, b) => a + (b.costPct ?? 0), 0) / foods.length)
      : 0;
  const avgMargin =
    withMargin.length > 0
      ? Math.round(
          withMargin.reduce((a, b) => a + (b.marginPct ?? 0), 0) / withMargin.length
        )
      : 0;

  const masters = recipes.filter((r) => r.isPrimary !== false).length;
  const variants = recipes.length - masters;

  const topMargin = [...withMargin]
    .sort((a, b) => (b.marginPct ?? -999) - (a.marginPct ?? -999))
    .slice(0, 6);

  const lowMarginAlerts = withMargin
    .filter((e) => (e.marginPct ?? 100) < 40)
    .sort((a, b) => (a.marginPct ?? 0) - (b.marginPct ?? 0));

  const catMap = new Map<string, number>();
  for (const r of recipes) {
    const key = (r.category || "general").trim().toLowerCase();
    catMap.set(key, (catMap.get(key) || 0) + 1);
  }
  const categories = Array.from(catMap.entries()).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-4">
      {/* KPIs de costos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="dash-panel p-4 space-y-1">
          <p className="text-xs text-[var(--dash-text-muted)]">Fichas activas</p>
          <p className="text-2xl font-bold text-[var(--dash-text)] dash-tabular">
            {recipes.length}
          </p>
          <p className="text-[11px] text-[var(--dash-text-muted)] dash-tabular">
            {masters} maestras · {variants} variantes
          </p>
        </div>

        <div className="dash-panel p-4 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[var(--dash-text-muted)]">Beverage Cost %</p>
            <Wine size={14} className="text-[var(--dash-gold-text)]" />
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-bold text-[var(--dash-text)] dash-tabular">
              {avgDrinkCost}%
            </p>
            <span className="text-[11px] text-[var(--dash-success-text)]">
              Objetivo: ≤ 24%
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--dash-surface-subtle)] overflow-hidden">
            <div
              className={`h-full rounded-full ${
                avgDrinkCost <= 24
                  ? "bg-[var(--dash-success)]"
                  : avgDrinkCost <= 32
                    ? "bg-[var(--dash-gold)]"
                    : "bg-[var(--dash-danger)]"
              }`}
              style={{ width: `${Math.min(100, avgDrinkCost)}%` }}
            />
          </div>
        </div>

        <div className="dash-panel p-4 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[var(--dash-text-muted)]">Food Cost %</p>
            <UtensilsCrossed size={14} className="text-[var(--dash-success-text)]" />
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-bold text-[var(--dash-text)] dash-tabular">
              {avgFoodCost}%
            </p>
            <span className="text-[11px] text-[var(--dash-success-text)]">
              Objetivo: ≤ 30%
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--dash-surface-subtle)] overflow-hidden">
            <div
              className={`h-full rounded-full ${
                avgFoodCost <= 30
                  ? "bg-[var(--dash-success)]"
                  : avgFoodCost <= 40
                    ? "bg-[var(--dash-gold)]"
                    : "bg-[var(--dash-danger)]"
              }`}
              style={{ width: `${Math.min(100, avgFoodCost)}%` }}
            />
          </div>
        </div>

        <div className="dash-panel p-4 space-y-1">
          <p className="text-xs text-[var(--dash-text-muted)]">Margen ponderado</p>
          <p className={`text-2xl font-bold dash-tabular ${getMarginToneClass(avgMargin)}`}>
            {avgMargin}%
          </p>
          <p className="text-[11px] text-[var(--dash-text-muted)]">
            {avgMargin >= 60 ? "Rentabilidad saludable" : "Oportunidad de ajuste"}
          </p>
        </div>
      </div>

      {/* Ranking y alertas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="dash-panel p-4 space-y-3">
          <div className="flex items-center gap-2">
            <TrendingUp size={15} className="text-[var(--dash-gold-text)]" />
            <h3 className="text-sm font-semibold text-[var(--dash-text)]">
              Fichas con mayor margen operativo
            </h3>
          </div>

          <div className="space-y-2">
            {topMargin.map((item, idx) => (
              <button
                key={item.recipe._id}
                type="button"
                onClick={() => onOpenDesigner(item.recipe)}
                className="w-full p-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] hover:border-[var(--dash-gold-border)] flex items-center justify-between gap-3 text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xs font-bold text-[var(--dash-text-muted)] dash-tabular">
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--dash-text)] truncate">
                      {getRecipeDisplayName(item.recipe)}
                    </p>
                    <p className="text-[11px] text-[var(--dash-text-muted)] dash-tabular">
                      Costo {formatRecipeMoney(item.cost)} · Venta{" "}
                      {formatRecipeMoney(item.sale)}
                    </p>
                  </div>
                </div>
                <span className={`text-sm font-bold dash-tabular ${getMarginToneClass(item.marginPct)}`}>
                  {item.marginPct}%
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="dash-panel p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle size={15} className="text-[var(--dash-danger-text)]" />
              <h3 className="text-sm font-semibold text-[var(--dash-text)]">
                Alertas de rentabilidad (&lt; 40%)
              </h3>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)] dash-tabular">
              {lowMarginAlerts.length}
            </span>
          </div>

          {lowMarginAlerts.length === 0 ? (
            <p className="text-xs text-[var(--dash-text-muted)] py-8 text-center">
              Todas las recetas superan el margen objetivo del 40%.
            </p>
          ) : (
            <div className="space-y-2">
              {lowMarginAlerts.map((item) => (
                <div
                  key={item.recipe._id}
                  className="p-3 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--dash-text)] truncate">
                      {getRecipeDisplayName(item.recipe)}
                    </p>
                    <p className="text-[11px] text-[var(--dash-danger-text)] dash-tabular">
                      Margen {item.marginPct}% · Requiere ajuste de precio o gramaje
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenDesigner(item.recipe)}
                    className="h-7 px-2.5 rounded-lg text-[11px] font-semibold border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text)] shrink-0"
                  >
                    Ajustar
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Distribución por categorías */}
      <section className="dash-panel p-4 space-y-3">
        <h3 className="text-xs font-semibold text-[var(--dash-text)]">
          Distribución por categorías
        </h3>
        <div className="flex flex-wrap gap-2.5">
          {categories.map(([cat, count]) => (
            <div
              key={cat}
              className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-4 py-2.5"
            >
              <p className="text-xs font-medium text-[var(--dash-text)]">
                {formatNaturalName(cat)}
              </p>
              <p className="text-lg font-bold text-[var(--dash-gold-text)] dash-tabular">
                {count}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
