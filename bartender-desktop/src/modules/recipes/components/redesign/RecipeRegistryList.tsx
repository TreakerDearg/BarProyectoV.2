import { useState } from "react";
import {
  Clock,
  FlaskConical,
  GitBranch,
  Pencil,
  Trash2,
  UtensilsCrossed,
  Wine,
} from "lucide-react";
import type { Recipe } from "../../types/recipe";
import type { InventoryItem } from "../../../inventory/types/inventory";
import type { Product } from "../../../../types/product";
import type { RegistryView } from "./RecipesTopBar";
import {
  computeRecipeMargin,
  computeRecipeTotalCost,
  formatNaturalName,
  formatRecipeMoney,
  formatSecondsCompact,
  getMarginToneClass,
  getRecipeDisplayName,
  getRecipeImage,
  getRecipeSalePrice,
  getRecipeTotalSeconds,
} from "../../utils/recipeViewHelpers";

interface RecipeRegistryListProps {
  recipes: Recipe[];
  selectedRecipeId?: string;
  view: RegistryView;
  variantsByParent: Map<string, Recipe[]>;
  inventoryMap: Map<string, InventoryItem>;
  productsById: Map<string, Product>;
  onSelectHero: (recipe: Recipe) => void;
  onEdit: (recipe: Recipe) => void;
  onDelete: (id: string) => Promise<void>;
}

export default function RecipeRegistryList({
  recipes,
  selectedRecipeId,
  view,
  variantsByParent,
  inventoryMap,
  productsById,
  onSelectHero,
  onEdit,
  onDelete,
}: RecipeRegistryListProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDelete(id);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  if (view === "list") {
    return (
      <div className="dash-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[11px] font-semibold text-[var(--dash-text-muted)]">
                <th className="py-2.5 px-4">Receta</th>
                <th className="py-2.5 px-3">Estación</th>
                <th className="py-2.5 px-3 text-right">Insumos</th>
                <th className="py-2.5 px-3 text-right">Costo</th>
                <th className="py-2.5 px-3 text-right">Venta POS</th>
                <th className="py-2.5 px-3 text-right">Margen</th>
                <th className="py-2.5 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--dash-border)] text-xs">
              {recipes.map((recipe) => {
                const id = recipe._id || "";
                const selected = id === selectedRecipeId;
                const cost = computeRecipeTotalCost(recipe, inventoryMap);
                const sale = getRecipeSalePrice(recipe, productsById);
                const { marginPct } = computeRecipeMargin(cost, sale);
                const varCount = (variantsByParent.get(id) ?? []).length;

                return (
                  <tr
                    key={id}
                    onClick={() => onSelectHero(recipe)}
                    className={`cursor-pointer transition-colors ${
                      selected
                        ? "bg-[var(--dash-gold-tint)]"
                        : "hover:bg-[var(--dash-surface-subtle)]"
                    }`}
                  >
                    <td className="py-2.5 px-4">
                      <p className="font-semibold text-[var(--dash-text)]">
                        {getRecipeDisplayName(recipe)}
                      </p>
                      <div className="flex items-center gap-2 text-[11px] text-[var(--dash-text-muted)]">
                        <span>{formatNaturalName(recipe.category) || "General"}</span>
                        {varCount > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-[var(--dash-accent-text)]">
                            <GitBranch size={10} />
                            {varCount}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                          recipe.type === "food"
                            ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                            : "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                        }`}
                      >
                        {recipe.type === "food" ? "Cocina" : "Barra"}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right dash-tabular text-[var(--dash-text-secondary)]">
                      {recipe.ingredients?.length ?? 0}
                    </td>
                    <td className="py-2.5 px-3 text-right dash-tabular font-medium text-[var(--dash-text)]">
                      {formatRecipeMoney(cost)}
                    </td>
                    <td className="py-2.5 px-3 text-right dash-tabular font-semibold text-[var(--dash-gold-text)]">
                      {formatRecipeMoney(sale)}
                    </td>
                    <td className="py-2.5 px-3 text-right dash-tabular font-bold">
                      <span className={getMarginToneClass(marginPct)}>
                        {marginPct !== null ? `${marginPct}%` : "N/A"}
                      </span>
                    </td>
                    <td
                      className="py-2.5 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {confirmDeleteId === id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 rounded-lg text-[11px] border border-[var(--dash-border)]"
                          >
                            No
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === id}
                            onClick={() => handleConfirmDelete(id)}
                            className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-[var(--dash-danger)] text-white"
                          >
                            {deletingId === id ? "..." : "Eliminar"}
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(recipe)}
                            aria-label="Editar receta"
                            className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-gold-text)]"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(id)}
                            aria-label="Eliminar receta"
                            className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-danger-text)]"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Vista Grilla compacta (sin cajas vacías cuando no hay foto)
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
      {recipes.map((recipe) => {
        const id = recipe._id || "";
        const selected = id === selectedRecipeId;
        const image = getRecipeImage(recipe, productsById);
        const cost = computeRecipeTotalCost(recipe, inventoryMap);
        const sale = getRecipeSalePrice(recipe, productsById);
        const { marginPct } = computeRecipeMargin(cost, sale);
        const totalSec = getRecipeTotalSeconds(recipe);
        const varCount = (variantsByParent.get(id) ?? []).length;

        return (
          <article
            key={id}
            onClick={() => onSelectHero(recipe)}
            className={`dash-panel flex flex-col justify-between overflow-hidden cursor-pointer transition-colors ${
              selected
                ? "border-[var(--dash-gold-border)]"
                : "hover:border-[var(--dash-text-muted)]/40"
            }`}
          >
            {image ? (
              <div className="aspect-[16/9] w-full overflow-hidden border-b border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]">
                <img
                  src={image}
                  alt={getRecipeDisplayName(recipe)}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
            ) : null}

            <div className="p-4 flex flex-col flex-1 gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  {!image && (
                    <span
                      className={`h-9 w-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${
                        recipe.type === "food"
                          ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                          : "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                      }`}
                    >
                      {recipe.type === "food" ? (
                        <UtensilsCrossed size={15} />
                      ) : (
                        <Wine size={15} />
                      )}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="text-[11px] text-[var(--dash-text-muted)] truncate">
                      {formatNaturalName(recipe.category) || "General"}
                    </p>
                    <h3 className="text-sm font-semibold text-[var(--dash-text)] leading-snug line-clamp-1">
                      {getRecipeDisplayName(recipe)}
                    </h3>
                  </div>
                </div>

                {varCount > 0 && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-medium border border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)] shrink-0 dash-tabular">
                    <GitBranch size={10} />
                    {varCount}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3 text-[11px] text-[var(--dash-text-muted)] dash-tabular">
                <span className="inline-flex items-center gap-1">
                  <FlaskConical size={11} />
                  {recipe.ingredients?.length ?? 0} insumos
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock size={11} />
                  {formatSecondsCompact(totalSec)}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 mt-auto border-t border-[var(--dash-border)]">
                <div>
                  <p className="text-[10px] text-[var(--dash-text-muted)]">Costo</p>
                  <p className="text-xs font-bold text-[var(--dash-text)] dash-tabular">
                    {formatRecipeMoney(cost)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[var(--dash-text-muted)]">Venta</p>
                  <p className="text-xs font-bold text-[var(--dash-gold-text)] dash-tabular">
                    {formatRecipeMoney(sale)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-[var(--dash-text-muted)]">Margen</p>
                  <p className={`text-xs font-bold dash-tabular ${getMarginToneClass(marginPct)}`}>
                    {marginPct !== null ? `${marginPct}%` : "N/A"}
                  </p>
                </div>
              </div>

              <div
                className="pt-2 border-t border-[var(--dash-border)] flex items-center justify-end gap-1.5"
                onClick={(e) => e.stopPropagation()}
              >
                {confirmDeleteId === id ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2 py-1 rounded-lg text-[11px] border border-[var(--dash-border)]"
                    >
                      No
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === id}
                      onClick={() => handleConfirmDelete(id)}
                      className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-[var(--dash-danger)] text-white"
                    >
                      {deletingId === id ? "..." : "Eliminar"}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onEdit(recipe)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                    >
                      <Pencil size={11} />
                      Diseñador
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(id)}
                      aria-label="Eliminar receta"
                      className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-danger-text)]"
                    >
                      <Trash2 size={12} />
                    </button>
                  </>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
