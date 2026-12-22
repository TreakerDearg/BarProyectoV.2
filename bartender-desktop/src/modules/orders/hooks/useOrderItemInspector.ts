import { useEffect, useRef, useState } from "react";
import { getRecipe, getRecipesByProduct } from "../../recipes/services/recipeService";
import type { Recipe } from "../../recipes/types/recipe";
import type { OrderItem } from "../types/order";
import { getItemProductId } from "../utils/orderFormatters";

interface InspectorRecipeState {
  recipe: Recipe | null;
  loading: boolean;
  error: string | null;
}

/**
 * Carga y cachea la ficha técnica (especificaciones, pasos e ingredientes con stock)
 * para el ítem enfocado en el inspector de Pedidos.
 */
export function useOrderItemInspector(item: OrderItem | null): InspectorRecipeState {
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cacheRef = useRef<Map<string, Recipe | null>>(new Map());

  const recipeId = item?.recipeId;
  const productId = item ? getItemProductId(item) : undefined;
  const itemType = item?.type;

  useEffect(() => {
    if (!item || itemType === "menu" || (!recipeId && !productId)) {
      setRecipe(null);
      setLoading(false);
      setError(null);
      return;
    }

    const cacheKey = recipeId ? `r:${recipeId}` : `p:${productId}`;
    if (cacheRef.current.has(cacheKey)) {
      setRecipe(cacheRef.current.get(cacheKey) || null);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    const load = async () => {
      try {
        let resolved: Recipe | null = null;
        if (recipeId) {
          resolved = await getRecipe(recipeId);
        } else if (productId) {
          const list = await getRecipesByProduct(productId);
          resolved =
            list.find((r) => r.isPrimary) ||
            list[0] ||
            null;
        }
        cacheRef.current.set(cacheKey, resolved);
        if (!cancelled) {
          setRecipe(resolved);
        }
      } catch {
        if (!cancelled) {
          setRecipe(null);
          setError("No se pudo cargar la ficha técnica de este producto");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [item, recipeId, productId, itemType]);

  return { recipe, loading, error };
}
