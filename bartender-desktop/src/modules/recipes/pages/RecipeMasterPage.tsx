import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, BookOpen } from "lucide-react";
import type { Recipe } from "../types/recipe";
import type { InventoryItem } from "../../inventory/types/inventory";
import type { Product } from "../../../types/product";
import {
  createRecipe,
  createRecipeVariant,
  deleteRecipe,
  getRecipes,
  updateRecipe,
} from "../services/recipeService";
import {
  createProduct,
  getProducts,
} from "../../products/services/productService";
import { getInventory } from "../../inventory/services/inventoryService";
import { socketService } from "../../../services/socket";
import {
  computeRecipeMargin,
  computeRecipeTotalCost,
  getIngredientDisplayName,
  getRecipeDisplayName,
  getRecipeSalePrice,
} from "../utils/recipeViewHelpers";
import RecipesTopBar, {
  type RecipesTab,
  type RegistryView,
  type StationFilter,
} from "../components/redesign/RecipesTopBar";
import HeroRecipeSpotlight from "../components/redesign/HeroRecipeSpotlight";
import RecipeRegistryList from "../components/redesign/RecipeRegistryList";
import RecipeDesignerView, {
  type DesignerSavePayload,
} from "../components/redesign/RecipeDesignerView";
import RecipesCostControlPanel from "../components/redesign/RecipesCostControlPanel";

export default function RecipeMasterPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [tab, setTab] = useState<RecipesTab>("library");
  const [station, setStation] = useState<StationFilter>("all");
  const [view, setView] = useState<RegistryView>("grid");
  const [search, setSearch] = useState("");

  const [heroRecipeId, setHeroRecipeId] = useState<string | null>(null);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [variantParent, setVariantParent] = useState<Recipe | null>(null);
  const [defaultCreateType, setDefaultCreateType] = useState<"drink" | "food">("drink");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [recRes, invRes, prodRes] = await Promise.allSettled([
        getRecipes(),
        getInventory({ limit: 500 }),
        getProducts(),
      ]);

      if (recRes.status === "fulfilled") {
        setRecipes(Array.isArray(recRes.value) ? recRes.value : []);
        setError(null);
      } else {
        setError("No se pudieron cargar las recetas.");
      }

      if (invRes.status === "fulfilled") {
        setInventory(Array.isArray(invRes.value) ? invRes.value : []);
      }
      if (prodRes.status === "fulfilled") {
        setProducts(Array.isArray(prodRes.value) ? prodRes.value : []);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error cargando el recetario"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
    socketService.connect();
    const onRefresh = () => {
      void loadData();
    };
    socketService.on("recipe:created", onRefresh);
    socketService.on("recipe:updated", onRefresh);
    socketService.on("recipe:deleted", onRefresh);
    socketService.on("inventory:stock_changed", onRefresh);
    return () => {
      socketService.off("recipe:created", onRefresh);
      socketService.off("recipe:updated", onRefresh);
      socketService.off("recipe:deleted", onRefresh);
      socketService.off("inventory:stock_changed", onRefresh);
    };
  }, [loadData]);

  const inventoryMap = useMemo(() => {
    const map = new Map<string, InventoryItem>();
    for (const i of inventory) {
      if (i._id) map.set(String(i._id), i);
    }
    return map;
  }, [inventory]);

  const productsById = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of products) {
      if (p._id) map.set(String(p._id), p);
    }
    return map;
  }, [products]);

  const variantsByParent = useMemo(() => {
    const map = new Map<string, Recipe[]>();
    for (const r of recipes) {
      if (r.parentId) {
        const list = map.get(String(r.parentId)) || [];
        list.push(r);
        map.set(String(r.parentId), list);
      }
    }
    return map;
  }, [recipes]);

  const counts = useMemo(
    () => ({
      all: recipes.length,
      drink: recipes.filter((r) => r.type === "drink").length,
      food: recipes.filter((r) => r.type === "food").length,
    }),
    [recipes]
  );

  const filteredRecipes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return recipes.filter((r) => {
      if (station !== "all" && r.type !== station) return false;
      if (!q) return true;
      const name = getRecipeDisplayName(r).toLowerCase();
      const cat = (r.category || "").toLowerCase();
      const ingMatch = (r.ingredients ?? []).some((ing) =>
        getIngredientDisplayName(ing, inventoryMap).toLowerCase().includes(q)
      );
      return name.includes(q) || cat.includes(q) || ingMatch;
    });
  }, [recipes, station, search, inventoryMap]);

  // Hero por defecto: la seleccionada o la de mayor margen
  const heroRecipe = useMemo(() => {
    if (heroRecipeId) {
      const found = filteredRecipes.find((r) => r._id === heroRecipeId);
      if (found) return found;
    }
    if (filteredRecipes.length === 0) return null;
    return [...filteredRecipes].sort((a, b) => {
      const ma =
        computeRecipeMargin(
          computeRecipeTotalCost(a, inventoryMap),
          getRecipeSalePrice(a, productsById)
        ).marginPct ?? -999;
      const mb =
        computeRecipeMargin(
          computeRecipeTotalCost(b, inventoryMap),
          getRecipeSalePrice(b, productsById)
        ).marginPct ?? -999;
      return mb - ma;
    })[0];
  }, [filteredRecipes, heroRecipeId, inventoryMap, productsById]);

  const openNewDesigner = (type: "drink" | "food") => {
    setDefaultCreateType(type);
    setEditingRecipe(null);
    setVariantParent(null);
    setTab("designer");
  };

  const openEditDesigner = (recipe: Recipe) => {
    setEditingRecipe(recipe);
    setVariantParent(null);
    setTab("designer");
  };

  const openVariantDesigner = (parent: Recipe) => {
    setEditingRecipe(null);
    setVariantParent(parent);
    setTab("designer");
  };

  const handleSaveDesigner = async (payload: DesignerSavePayload) => {
    let productId = payload.existingProductId;

    if (payload.productMode === "create") {
      const createdProduct = await createProduct({
        name: payload.newProductName,
        description: payload.method || "",
        price: payload.newProductPrice,
        cost: 0,
        category: payload.category,
        type: payload.type,
        drinkStyle: payload.type === "drink" ? "author" : undefined,
        image: payload.image || undefined,
        available: true,
        featured: false,
        tags: [],
        dietaryRestrictions: [],
        preparationTime: Math.max(
          1,
          Math.round(
            payload.steps.reduce((acc, s) => acc + Number(s.time || 0), 0) / 60
          )
        ),
      }, payload.imageFile || null);
      if (!createdProduct?._id) {
        throw new Error("No se pudo crear el producto en la carta.");
      }
      productId = createdProduct._id;
    }

    const recipeBody: Recipe = {
      product: { _id: productId, name: payload.newProductName || "" },
      type: payload.type,
      category: payload.category,
      method: payload.method,
      image: payload.image || "",
      isPrimary: payload.isPrimary,
      parentId: payload.parentId,
      variantName: payload.variantName,
      variantType: payload.variantType,
      ingredients: payload.ingredients.map((i, idx) => ({
        inventoryItem: { _id: i.inventoryItem, name: "" },
        quantity: i.quantity,
        unit: i.unit,
        order: idx,
      })),
      steps: payload.steps,
    };

    if (payload.recipeId) {
      await updateRecipe(payload.recipeId, recipeBody, payload.imageFile || null);
    } else if (payload.parentId && !payload.isPrimary) {
      await createRecipeVariant(payload.parentId, {
        ...recipeBody,
        variantName: payload.variantName || "Variante",
        isPrimary: false,
      });
    } else {
      await createRecipe(recipeBody, payload.imageFile || null);
    }

    setEditingRecipe(null);
    setVariantParent(null);
    setTab("library");
    await loadData();
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteRecipe(id);
      setRecipes((prev) => prev.filter((r) => r._id !== id));
      if (heroRecipeId === id) setHeroRecipeId(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo eliminar la receta"
      );
    }
  };

  const currentDesignerVariants = editingRecipe?._id
    ? variantsByParent.get(editingRecipe._id) ?? []
    : [];

  return (
    <div className="w-full space-y-4 pb-6">
      <RecipesTopBar
        tab={tab}
        onTabChange={(next) => {
          if (next === "designer" && !editingRecipe && !variantParent && heroRecipe) {
            setEditingRecipe(heroRecipe);
          }
          setTab(next);
        }}
        station={station}
        onStationChange={setStation}
        counts={counts}
        view={view}
        onViewChange={setView}
        search={search}
        onSearchChange={setSearch}
        loading={loading}
        onRefresh={() => void loadData()}
        onCreate={openNewDesigner}
      />

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-xs font-medium text-[var(--dash-danger-text)]"
        >
          <AlertCircle size={14} />
          {error}
        </div>
      )}

      {tab === "library" && (
        <>
          {loading && recipes.length === 0 ? (
            <div className="space-y-4">
              <div className="dash-panel h-64 animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="dash-panel h-40 animate-pulse" />
                ))}
              </div>
            </div>
          ) : filteredRecipes.length === 0 ? (
            <div className="dash-panel py-14 text-center space-y-2">
              <BookOpen
                size={24}
                className="mx-auto text-[var(--dash-text-muted)]"
              />
              <p className="text-sm font-medium text-[var(--dash-text)]">
                No encontramos fichas técnicas
              </p>
              <p className="text-xs text-[var(--dash-text-muted)]">
                Crea una nueva bebida o plato para comenzar tu recetario.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {heroRecipe && (
                <HeroRecipeSpotlight
                  recipe={heroRecipe}
                  variantsCount={
                    heroRecipe._id
                      ? (variantsByParent.get(heroRecipe._id) ?? []).length
                      : 0
                  }
                  inventoryMap={inventoryMap}
                  productsById={productsById}
                  onOpenDesigner={openEditDesigner}
                  onCreateVariant={openVariantDesigner}
                />
              )}

              <div className="space-y-2.5">
                <h2 className="text-xs font-semibold text-[var(--dash-text-muted)]">
                  Registro de recetas ({filteredRecipes.length})
                </h2>
                <RecipeRegistryList
                  recipes={filteredRecipes}
                  selectedRecipeId={heroRecipe?._id}
                  view={view}
                  variantsByParent={variantsByParent}
                  inventoryMap={inventoryMap}
                  productsById={productsById}
                  onSelectHero={(r) => setHeroRecipeId(r._id || null)}
                  onEdit={openEditDesigner}
                  onDelete={handleDelete}
                />
              </div>
            </div>
          )}
        </>
      )}

      {tab === "designer" && (
        <RecipeDesignerView
          key={
            editingRecipe?._id ||
            (variantParent?._id ? `var-${variantParent._id}` : `new-${defaultCreateType}`)
          }
          initialRecipe={editingRecipe}
          defaultType={defaultCreateType}
          variantParent={variantParent}
          variants={currentDesignerVariants}
          inventory={inventory}
          products={products}
          onSave={handleSaveDesigner}
          onCancel={() => {
            setEditingRecipe(null);
            setVariantParent(null);
            setTab("library");
          }}
          onCreateVariant={openVariantDesigner}
          onSelectRecipe={openEditDesigner}
        />
      )}

      {tab === "costs" && (
        <RecipesCostControlPanel
          recipes={recipes}
          inventoryMap={inventoryMap}
          productsById={productsById}
          onOpenDesigner={openEditDesigner}
        />
      )}
    </div>
  );
}
