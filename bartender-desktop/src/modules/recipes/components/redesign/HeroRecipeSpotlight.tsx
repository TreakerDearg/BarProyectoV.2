import {
  Clock,
  FlaskConical,
  GitBranch,
  ListOrdered,
  Pencil,
  UtensilsCrossed,
  Wine,
} from "lucide-react";
import type { Recipe } from "../../types/recipe";
import type { InventoryItem } from "../../../inventory/types/inventory";
import type { Product } from "../../../../types/product";
import {
  computeRecipeMargin,
  computeRecipeTotalCost,
  formatNaturalName,
  formatRecipeMoney,
  formatSecondsCompact,
  getIngredientDisplayName,
  getMarginToneClass,
  getRecipeDisplayName,
  getRecipeImage,
  getRecipeSalePrice,
  getRecipeTotalSeconds,
} from "../../utils/recipeViewHelpers";

interface HeroRecipeSpotlightProps {
  recipe: Recipe;
  variantsCount: number;
  inventoryMap: Map<string, InventoryItem>;
  productsById: Map<string, Product>;
  onOpenDesigner: (recipe: Recipe) => void;
  onCreateVariant: (recipe: Recipe) => void;
}

export default function HeroRecipeSpotlight({
  recipe,
  variantsCount,
  inventoryMap,
  productsById,
  onOpenDesigner,
  onCreateVariant,
}: HeroRecipeSpotlightProps) {
  const name = getRecipeDisplayName(recipe);
  const image = getRecipeImage(recipe, productsById);
  const cost = computeRecipeTotalCost(recipe, inventoryMap);
  const salePrice = getRecipeSalePrice(recipe, productsById);
  const { marginPct } = computeRecipeMargin(cost, salePrice);
  const totalSec = getRecipeTotalSeconds(recipe);
  const ingredients = recipe.ingredients ?? [];
  const steps = recipe.steps ?? [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
      {/* Tarjeta principal estilo Protocol Grimoire */}
      <article className="lg:col-span-7 dash-panel overflow-hidden flex flex-col justify-between">
        {image ? (
          <div className="relative aspect-[16/7] w-full overflow-hidden border-b border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]">
            <img
              src={image}
              alt={name}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[var(--dash-surface)] via-transparent to-transparent" />
          </div>
        ) : null}

        <div className="p-5 flex flex-col flex-1 gap-4 justify-between">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                  recipe.type === "food"
                    ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                    : "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                }`}
              >
                {recipe.type === "food" ? <UtensilsCrossed size={11} /> : <Wine size={11} />}
                {recipe.type === "food" ? "Estación cocina" : "Estación barra"}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]">
                {formatNaturalName(recipe.category) || "General"}
              </span>
              {variantsCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] border border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)] dash-tabular">
                  <GitBranch size={11} />
                  {variantsCount} variante{variantsCount === 1 ? "" : "s"}
                </span>
              )}
            </div>

            <h2 className="text-2xl font-bold tracking-tight text-[var(--dash-text)]">
              {name}
            </h2>

            {recipe.method && (
              <p className="text-xs text-[var(--dash-text-secondary)] leading-relaxed max-w-xl">
                {recipe.method}
              </p>
            )}
          </div>

          {/* Métricas + Acciones */}
          <div className="space-y-4 pt-3 border-t border-[var(--dash-border)]">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <p className="text-[11px] text-[var(--dash-text-muted)]">Costo real</p>
                <p className="text-base font-bold text-[var(--dash-text)] dash-tabular">
                  {formatRecipeMoney(cost)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[var(--dash-text-muted)]">Venta POS</p>
                <p className="text-base font-bold text-[var(--dash-gold-text)] dash-tabular">
                  {formatRecipeMoney(salePrice)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[var(--dash-text-muted)]">Margen bruto</p>
                <p className={`text-base font-bold dash-tabular ${getMarginToneClass(marginPct)}`}>
                  {marginPct !== null ? `${marginPct}%` : "N/A"}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[var(--dash-text-muted)]">Tiempo total</p>
                <p className="inline-flex items-center gap-1 text-base font-bold text-[var(--dash-text)] dash-tabular">
                  <Clock size={13} className="text-[var(--dash-text-muted)]" />
                  {formatSecondsCompact(totalSec)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenDesigner(recipe)}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90"
              >
                <Pencil size={13} />
                Abrir en diseñador
              </button>
              <button
                type="button"
                onClick={() => onCreateVariant(recipe)}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)] hover:border-[var(--dash-accent-border)]"
              >
                <GitBranch size={13} />
                Crear variante
              </button>
            </div>
          </div>
        </div>
      </article>

      {/* Columna derecha: Matriz de composición + Pasos de protocolo */}
      <div className="lg:col-span-5 flex flex-col gap-4">
        <section className="dash-panel p-4 flex-1 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FlaskConical size={14} className="text-[var(--dash-success-text)]" />
              <h3 className="text-xs font-semibold text-[var(--dash-text)]">
                Matriz de composición
              </h3>
            </div>
            <span className="text-[11px] text-[var(--dash-text-muted)] dash-tabular">
              {ingredients.length} insumos
            </span>
          </div>

          {ingredients.length === 0 ? (
            <p className="text-xs text-[var(--dash-text-muted)] py-3">
              Sin insumos cargados.
            </p>
          ) : (
            <div className="divide-y divide-[var(--dash-border)]">
              {ingredients.slice(0, 6).map((ing, idx) => (
                <div
                  key={idx}
                  className="py-1.5 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="text-[var(--dash-text-secondary)] truncate">
                    {getIngredientDisplayName(ing, inventoryMap)}
                  </span>
                  <span className="font-semibold text-[var(--dash-text)] dash-tabular shrink-0">
                    {ing.quantity} {ing.unit}
                  </span>
                </div>
              ))}
              {ingredients.length > 6 && (
                <p className="pt-1.5 text-[11px] text-[var(--dash-text-muted)]">
                  +{ingredients.length - 6} insumos más en el diseñador
                </p>
              )}
            </div>
          )}
        </section>

        <section className="dash-panel p-4 flex-1 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ListOrdered size={14} className="text-[var(--dash-accent-text)]" />
              <h3 className="text-xs font-semibold text-[var(--dash-text)]">
                Protocolo de pasos
              </h3>
            </div>
            <span className="text-[11px] text-[var(--dash-text-muted)] dash-tabular">
              {steps.length} paso{steps.length === 1 ? "" : "s"}
            </span>
          </div>

          {steps.length === 0 ? (
            <p className="text-xs text-[var(--dash-text-muted)] py-3">
              Aún no hay pasos registrados.
            </p>
          ) : (
            <ol className="space-y-2">
              {steps.slice(0, 4).map((step, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-xs">
                  <span className="font-bold text-[var(--dash-accent-text)] dash-tabular shrink-0 mt-0.5">
                    {String(step.stepNumber || idx + 1).padStart(2, "0")}
                  </span>
                  <p className="text-[var(--dash-text-secondary)] leading-relaxed line-clamp-2">
                    {step.instruction}
                  </p>
                </li>
              ))}
              {steps.length > 4 && (
                <li className="text-[11px] text-[var(--dash-text-muted)]">
                  +{steps.length - 4} pasos más en el diseñador
                </li>
              )}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
