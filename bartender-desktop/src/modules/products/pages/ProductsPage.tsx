import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, PackageOpen } from "lucide-react";
import type { Product } from "../../../types/product";
import {
  createProduct,
  deleteProduct,
  getProducts,
  toggleAvailability,
  updateProduct,
} from "../services/productService";
import { getRecipes } from "../../recipes/services/recipeService";
import type { Recipe } from "../../recipes/types/recipe";
import { useProductUiStore } from "../store/productUiStore";
import { socketService } from "../../../services/socket";
import {
  computeProductMargin,
  formatNaturalTitle,
  getEffectivePrice,
  getRecipeIntegrityStatus,
} from "../utils/productFormatters";
import ProductsToolbar from "../components/header/ProductsToolbar";
import ProductsKpiStrip from "../components/header/ProductsKpiStrip";
import ProductsFiltersBar from "../components/header/ProductsFiltersBar";
import ProductsTableView from "../components/list/ProductsTableView";
import ProductCard from "../components/ProductCard";
import ProductDetailDrawer from "../components/ProductDetailDrawer";
import ProductForm from "../components/ProductForm";

export default function ProductsPage() {
  const {
    view,
    setView,
    pageView,
    setPageView,
    selectedProduct,
    isDrawerOpen,
    openDrawer,
    closeDrawer,
    activeCategory,
    setActiveCategory,
    typeFilter,
    setTypeFilter,
    sortBy,
    setSortBy,
  } = useProductUiStore();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const loadProducts = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [prodRes, recRes] = await Promise.allSettled([
        getProducts(),
        getRecipes(),
      ]);

      if (prodRes.status === "rejected") {
        throw prodRes.reason;
      }

      const rawProducts = Array.isArray(prodRes.value) ? prodRes.value : [];
      const rawRecipes =
        recRes.status === "fulfilled" && Array.isArray(recRes.value)
          ? (recRes.value as Recipe[])
          : [];

      const recipeByProduct = new Map<string, Recipe>();
      for (const r of rawRecipes) {
        const ref = r.product as unknown;
        const pid =
          typeof ref === "string"
            ? ref
            : ref && typeof ref === "object" && "_id" in ref
              ? String((ref as { _id?: unknown })._id ?? "")
              : "";
        if (!pid) continue;
        if (!recipeByProduct.has(pid) || r.isPrimary !== false) {
          recipeByProduct.set(pid, r);
        }
      }

      const enriched: Product[] = rawProducts.map((p) => {
        const pid = p._id ? String(p._id) : "";
        const rec = pid ? recipeByProduct.get(pid) : undefined;
        if (!rec) return p;

        const mappedIngredients = (rec.ingredients || []).map((ing) => {
          const invRef = ing.inventoryItem as unknown;
          const invName =
            invRef && typeof invRef === "object" && "name" in invRef
              ? String((invRef as { name?: string }).name || "Insumo")
              : "Insumo";
          return {
            name: invName,
            quantity: Number(ing.quantity ?? 0),
            unit: ing.unit || "unit",
          };
        });

        return {
          ...p,
          hasRecipe: true,
          recipeId: rec._id || p.recipeId,
          recipe:
            p.recipe?.ingredients && p.recipe.ingredients.length > 0
              ? p.recipe
              : {
                  _id: rec._id,
                  ingredients: mappedIngredients,
                  preparationTime: Array.isArray(rec.steps)
                    ? Math.round(
                        rec.steps.reduce(
                          (acc, s) => acc + Number(s.time ?? 30),
                          0
                        ) / 60
                      )
                    : undefined,
                },
        };
      });

      setProducts(enriched);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudieron cargar los productos"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadProducts(false);
    socketService.connect();
    const onRefresh = () => {
      void loadProducts(true);
    };
    socketService.on("product:created", onRefresh);
    socketService.on("product:updated", onRefresh);
    socketService.on("product:deleted", onRefresh);
    socketService.on("product:availability_changed", onRefresh);
    socketService.on("promotion:update", onRefresh);
    socketService.on("promotion:change", onRefresh);
    socketService.on("recipe:created", onRefresh);
    socketService.on("recipe:updated", onRefresh);
    socketService.on("recipe:deleted", onRefresh);
    return () => {
      socketService.off("product:created", onRefresh);
      socketService.off("product:updated", onRefresh);
      socketService.off("product:deleted", onRefresh);
      socketService.off("product:availability_changed", onRefresh);
      socketService.off("promotion:update", onRefresh);
      socketService.off("promotion:change", onRefresh);
      socketService.off("recipe:created", onRefresh);
      socketService.off("recipe:updated", onRefresh);
      socketService.off("recipe:deleted", onRefresh);
    };
  }, [loadProducts]);

  const categories = useMemo(() => {
    const map = new Map<string, { name: string; count: number; type: "drink" | "food" }>();
    for (const p of products) {
      const key = (p.category || "").trim().toLowerCase();
      if (!key) continue;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { name: key, count: 1, type: p.type });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [products]);

  const categoryNames = useMemo(
    () => categories.map((c) => formatNaturalTitle(c.name)),
    [categories]
  );

  const counts = useMemo(
    () => ({
      all: products.length,
      drink: products.filter((p) => p.type === "drink").length,
      food: products.filter((p) => p.type === "food").length,
      unavailable: products.filter((p) => !p.available).length,
      available: products.filter((p) => p.available).length,
      linkedRecipes: products.filter((p) => getRecipeIntegrityStatus(p).linked)
        .length,
      withPromo: products.filter((p) => Boolean(p.activePromotion)).length,
    }),
    [products]
  );

  const avgMargin = useMemo(() => {
    const margins = products
      .map((p) => computeProductMargin(getEffectivePrice(p), p.cost))
      .filter((m): m is number => m !== null);
    if (margins.length === 0) return null;
    return Math.round(margins.reduce((a, b) => a + b, 0) / margins.length);
  }, [products]);

  const globalMultiplier = useMemo(() => {
    const sample = products.find(
      (p) => typeof p.pricingMultiplier === "number" && p.pricingMultiplier > 0
    );
    return sample?.pricingMultiplier ?? 1;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (typeFilter === "drink" && p.type !== "drink") return false;
      if (typeFilter === "food" && p.type !== "food") return false;
      if (typeFilter === "unavailable" && p.available) return false;
      if (activeCategory && (p.category || "").trim().toLowerCase() !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.category || "").toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q) ||
        (p.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "price_desc") return getEffectivePrice(b) - getEffectivePrice(a);
      if (sortBy === "price_asc") return getEffectivePrice(a) - getEffectivePrice(b);
      if (sortBy === "margin_desc") {
        return (
          (computeProductMargin(getEffectivePrice(b), b.cost) ?? -999) -
          (computeProductMargin(getEffectivePrice(a), a.cost) ?? -999)
        );
      }
      if (sortBy === "margin_asc") {
        return (
          (computeProductMargin(getEffectivePrice(a), a.cost) ?? 999) -
          (computeProductMargin(getEffectivePrice(b), b.cost) ?? 999)
        );
      }
      return a.name.localeCompare(b.name, "es");
    });
  }, [products, typeFilter, activeCategory, search, sortBy]);

  const handleSave = async (product: Product, imageFile?: File | null) => {
    if (product._id) {
      await updateProduct(product._id, product, imageFile);
    } else {
      await createProduct(product, imageFile);
    }
    setEditingProduct(null);
    setPageView("list");
    await loadProducts(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteProduct(id);
      setProducts((prev) => prev.filter((p) => p._id !== id));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo eliminar el producto"
      );
    }
  };

  const handleToggleAvailability = async (product: Product) => {
    const id = product._id;
    if (!id) return;
    const prevAvailable = product.available;
    setTogglingId(id);
    setProducts((prev) =>
      prev.map((p) => (p._id === id ? { ...p, available: !prevAvailable } : p))
    );
    try {
      const updated = await toggleAvailability(id);
      setProducts((prev) =>
        prev.map((p) =>
          p._id === id
            ? {
              ...p,
              available:
                typeof updated?.available === "boolean"
                  ? updated.available
                  : !prevAvailable,
            }
            : p
        )
      );
    } catch (err) {
      setProducts((prev) =>
        prev.map((p) => (p._id === id ? { ...p, available: prevAvailable } : p))
      );
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo actualizar la disponibilidad"
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Nombre",
      "Tipo",
      "Categoría",
      "Precio base",
      "Precio vigente",
      "Costo",
      "Margen %",
      "Disponible",
    ];
    const rows = filteredProducts.map((p) => {
      const eff = getEffectivePrice(p);
      const margin = computeProductMargin(eff, p.cost);
      return [
        `"${p.name.replace(/"/g, '""')}"`,
        p.type === "drink" ? "Bebida" : "Comida",
        `"${formatNaturalTitle(p.category)}"`,
        p.price,
        eff,
        p.cost,
        margin ?? "",
        p.available ? "Sí" : "No",
      ].join(",");
    });
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "productos-carta.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const activeFilterCount =
    (activeCategory ? 1 : 0) + (typeFilter !== "all" ? 1 : 0);

  if (pageView === "form") {
    return (
      <div className="w-full pb-6">
        <ProductForm
          product={editingProduct}
          categoryNames={categoryNames}
          globalMultiplier={globalMultiplier}
          onSave={handleSave}
          onClose={() => {
            setEditingProduct(null);
            setPageView("list");
          }}
        />
      </div>
    );
  }

  return (
    <div className="w-full space-y-4 pb-6">
      <ProductsToolbar
        totalCount={counts.all}
        availableCount={counts.available}
        drinkCount={counts.drink}
        foodCount={counts.food}
        search={search}
        onSearchChange={setSearch}
        view={view}
        onViewChange={setView}
        showFilters={showFilters}
        onToggleFilters={() => setShowFilters((v) => !v)}
        activeFilterCount={activeFilterCount}
        refreshing={refreshing}
        onRefresh={() => loadProducts(true)}
        onExport={handleExportCsv}
        onCreate={() => {
          setEditingProduct(null);
          setPageView("form");
        }}
      />

      <ProductsKpiStrip
        total={counts.all}
        available={counts.available}
        linkedRecipes={counts.linkedRecipes}
        avgMargin={avgMargin}
        withPromo={counts.withPromo}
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

      <ProductsFiltersBar
        typeFilter={typeFilter}
        onTypeFilterChange={setTypeFilter}
        counts={counts}
        categories={categories}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        sortBy={sortBy}
        onSortChange={setSortBy}
        showExpanded={showFilters}
      />

      {loading && products.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3.5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-44 rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface)] animate-pulse"
            />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="dash-panel py-14 text-center space-y-2">
          <PackageOpen
            size={24}
            className="mx-auto text-[var(--dash-text-muted)]"
          />
          <p className="text-sm font-medium text-[var(--dash-text)]">
            No encontramos productos para esta vista
          </p>
          <p className="text-xs text-[var(--dash-text-muted)]">
            Prueba limpiar los filtros o crea un nuevo producto para tu carta.
          </p>
        </div>
      ) : view === "list" ? (
        <ProductsTableView
          products={filteredProducts}
          togglingId={togglingId}
          onView={openDrawer}
          onEdit={(prod) => {
            setEditingProduct(prod);
            setPageView("form");
          }}
          onDelete={handleDelete}
          onToggleAvailability={handleToggleAvailability}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product._id}
              product={product}
              toggling={togglingId === product._id}
              onView={openDrawer}
              onEdit={(prod) => {
                setEditingProduct(prod);
                setPageView("form");
              }}
              onDelete={handleDelete}
              onToggleAvailability={handleToggleAvailability}
            />
          ))}
        </div>
      )}

      <ProductDetailDrawer
        product={selectedProduct}
        isOpen={isDrawerOpen}
        onClose={closeDrawer}
        onEdit={(prod) => {
          setEditingProduct(prod);
          setPageView("form");
        }}
        onDelete={handleDelete}
      />
    </div>
  );
}
