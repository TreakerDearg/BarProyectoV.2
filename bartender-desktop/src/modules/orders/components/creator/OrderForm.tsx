import { useEffect, useMemo, useState } from "react";
import { getProducts } from "../../../products/services/productService";
import { getTables } from "../../../tables/services/tableService";
import { getMenus } from "../../../menus/services/menuService";
import { getRecipes } from "../../../recipes/services/recipeService";
import { createOrder } from "../../services/orderService";
import type { Product } from "../../../../types/product";
import type { Table } from "../../../tables/types/table";
import type { Menu } from "../../../menus/types/menu";
import type { Recipe } from "../../../recipes/types/recipe";
import OrderCatalogGrid, { type CatalogCategory, type DietaryFilter } from "./OrderCatalogGrid";
import OrderCartSidebar, { type DraftOrderItem } from "./OrderCartSidebar";
import OrderVariantDialog from "./OrderVariantDialog";

interface OrderFormProps {
  tableId?: string;
  tableNumber?: number;
  sessionId?: string;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function OrderForm({
  tableId: initialTableId,
  tableNumber: initialTableNumber,
  sessionId: initialSessionId,
  onClose,
  onSuccess,
}: OrderFormProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [menus, setMenus] = useState<Menu[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [items, setItems] = useState<DraftOrderItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<CatalogCategory>("all");
  const [activeDietary, setActiveDietary] = useState<DietaryFilter>(null);
  const [selectedTableId, setSelectedTableId] = useState(initialTableId || "");
  const [selectedTableNumber, setSelectedTableNumber] = useState(initialTableNumber || 0);
  const [sessionId, setSessionId] = useState(initialSessionId || "");
  const [variantPicker, setVariantPicker] = useState<{
    product: Product;
    variants: Recipe[];
  } | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [prodData, menuData, tableData, recipeData] = await Promise.all([
          getProducts(),
          getMenus(),
          !initialTableId ? getTables() : Promise.resolve([]),
          getRecipes().catch(() => []),
        ]);
        setProducts(Array.isArray(prodData) ? prodData : []);
        setMenus(Array.isArray(menuData) ? menuData : []);
        setTables(Array.isArray(tableData) ? tableData : []);
        setRecipes(Array.isArray(recipeData) ? recipeData : []);
      } catch {
        setError("No se pudo cargar la carta de productos");
      }
    };
    loadData();
  }, [initialTableId]);

  const variantsByProduct = useMemo(() => {
    const map = new Map<string, Recipe[]>();
    if (!recipes.length) return map;

    const primaryByProduct = new Map<string, Recipe>();
    recipes.forEach((r) => {
      const pId = typeof r.product === "object" ? r.product?._id : r.product;
      if (pId && (r.isPrimary || !r.parentId) && !primaryByProduct.has(pId)) {
        primaryByProduct.set(pId, r);
      }
    });

    recipes.forEach((r) => {
      if (r.isPrimary || !r._id) return;
      const pId = typeof r.product === "object" ? r.product?._id : r.product;
      if (!pId) return;
      const current = map.get(pId) || [];
      if (!current.some((x) => x._id === r._id)) {
        map.set(pId, [...current, r]);
      }
    });

    primaryByProduct.forEach((primary, pId) => {
      recipes.forEach((r) => {
        if (!r.isPrimary && r._id && r.parentId === primary._id) {
          const current = map.get(pId) || [];
          if (!current.some((x) => x._id === r._id)) {
            map.set(pId, [...current, r]);
          }
        }
      });
    });

    return map;
  }, [recipes]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q) ||
        p.tags?.some((t) => t.toLowerCase().includes(q));
      const matchCat =
        activeCategory === "all" || p.type === activeCategory || activeCategory === "menu";
      const matchDiet = !activeDietary || p.dietaryRestrictions?.includes(activeDietary);
      return matchSearch && matchCat && matchDiet;
    });
  }, [products, search, activeCategory, activeDietary]);

  const filteredMenus = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menus.filter((m) => {
      const matchSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.description?.toLowerCase().includes(q);
      const matchCat = activeCategory === "all" || activeCategory === "menu";
      const matchDiet = !activeDietary || m.dietaryRestrictions?.includes(activeDietary);
      return matchSearch && matchCat && matchDiet && m.active;
    });
  }, [menus, search, activeCategory, activeDietary]);

  const addItemToTicket = (product: Product, variant?: Recipe | null) => {
    if (!product._id) return;
    const variantId = variant?._id;
    const variantName = variant?.variantName;
    const key = variantId ? `${product._id}_${variantId}` : `${product._id}_base`;
    const displayName = variantName ? `${product.name} (${variantName})` : product.name;
    const effectiveBase = Number(product.dynamicPrice ?? product.price);
    const finalPrice =
      variant?.newPrice && variant.newPrice > 0 ? variant.newPrice : effectiveBase;
    const promo = !variantId ? product.activePromotion : null;
    const promoDiscountUnit =
      promo && promo.type !== "2X1" && product.multiplierPrice != null
        ? Math.max(0, product.multiplierPrice - effectiveBase)
        : 0;

    setItems((prev) => {
      const exists = prev.find((i) => i.key === key);
      if (exists) {
        return prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [
        ...prev,
        {
          key,
          product: product._id,
          name: displayName,
          quantity: 1,
          price: finalPrice,
          baseUnitPrice: product.multiplierPrice ?? product.price,
          promoType: promo?.type,
          promoName: promo?.name,
          promoDiscountUnit,
          type: product.type,
          variantId,
          variantName,
          recipeId: variant?._id,
        },
      ];
    });
    setVariantPicker(null);
  };

  const handleProductClick = (product: Product) => {
    if (!product._id) return;
    const variants = variantsByProduct.get(product._id) || [];
    if (variants.length > 0) {
      setVariantPicker({ product, variants });
    } else {
      addItemToTicket(product, null);
    }
  };

  const addMenu = (menu: Menu) => {
    if (!menu._id) return;
    const key = `menu_${menu._id}`;
    setItems((prev) => {
      const exists = prev.find((i) => i.key === key);
      if (exists) {
        return prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [
        ...prev,
        { key, menu: menu._id, name: menu.name, quantity: 1, price: 0, type: "menu" },
      ];
    });
  };

  const total = useMemo(
    () => items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    [items]
  );

  const canSubmit = items.length > 0 && Boolean(selectedTableId) && Boolean(sessionId) && !loading;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionId) {
      setError("La mesa seleccionada no tiene una sesión activa");
      return;
    }
    if (!canSubmit) return;

    setLoading(true);
    setError(null);
    try {
      await createOrder({
        table: selectedTableId,
        sessionId,
        items: items.map((i) => ({
          product: i.product,
          menu: i.menu,
          quantity: i.quantity,
          price: i.price,
          notes: i.notes?.trim() || undefined,
          variantId: i.variantId,
          variantName: i.variantName,
          recipeId: i.recipeId,
        })),
      });
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      const e2 = err as Error;
      setError(e2.message || "Error al confirmar la comanda");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-[85vh] max-h-[820px] w-full overflow-hidden rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface)] shadow-2xl">
      <OrderCatalogGrid
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        activeDietary={activeDietary}
        onDietaryChange={setActiveDietary}
        search={search}
        onSearchChange={setSearch}
        products={filteredProducts}
        menus={filteredMenus}
        tableNumber={selectedTableNumber}
        hasTable={Boolean(selectedTableId)}
        onClose={onClose}
        onSelectProduct={handleProductClick}
        onSelectMenu={addMenu}
        lookup={{
          getProductCount: (id) =>
            items.filter((i) => i.product === id).reduce((acc, i) => acc + i.quantity, 0),
          getMenuCount: (id) => items.find((i) => i.menu === id)?.quantity || 0,
          getVariantCount: (id) => variantsByProduct.get(id)?.length || 0,
        }}
      />

      <OrderCartSidebar
        items={items}
        tables={tables}
        showTablePicker={!initialTableId}
        selectedTableId={selectedTableId}
        selectedTableNumber={selectedTableNumber}
        onSelectTable={(t) => {
          setSelectedTableId(t._id || "");
          setSelectedTableNumber(t.number);
          if (t.currentSessionId) setSessionId(t.currentSessionId);
        }}
        onUpdateQty={(key, qty) =>
          setItems((prev) =>
            qty <= 0
              ? prev.filter((i) => i.key !== key)
              : prev.map((i) => (i.key === key ? { ...i, quantity: qty } : i))
          )
        }
        onUpdateNotes={(key, notes) =>
          setItems((prev) => prev.map((i) => (i.key === key ? { ...i, notes } : i)))
        }
        total={total}
        canSubmit={canSubmit}
        loading={loading}
        error={error}
        onSubmit={handleSubmit}
      />

      {variantPicker && (
        <OrderVariantDialog
          product={variantPicker.product}
          variants={variantPicker.variants}
          onSelect={(v) => addItemToTicket(variantPicker.product, v)}
          onClose={() => setVariantPicker(null)}
        />
      )}
    </div>
  );
}
