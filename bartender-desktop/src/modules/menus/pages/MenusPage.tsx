import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  Layers,
  LayoutGrid,
} from "lucide-react";
import type { Menu } from "../../../types/menu";
import type { Product } from "../../../types/product";
import type { Recipe } from "../../recipes/types/recipe";
import type { InventoryItem } from "../../inventory/types/inventory";
import type { Promotion } from "../../promotions/types/promotion";
import {
  deleteMenu,
  getMenus,
  updateMenu,
} from "../../../services/menuService";
import { getProducts } from "../../products/services/productService";
import { getRecipes } from "../../recipes/services/recipeService";
import { getInventory } from "../../inventory/services/inventoryService";
import { getPromotions } from "../../promotions/services/promotionService";
import { socketService } from "../../../services/socket";
import { useMenuTutorial } from "../hooks/useMenuTutorial";
import {
  computeMenuRecipeCoverage,
  computeMenuSystemHealth,
  extractProductRefId,
  getMenuActivePromos,
} from "../utils/menuArchitectureHelpers";
import MenusTopBar, {
  type MenusWorkspaceTab,
} from "../components/architecture/MenusTopBar";
import MenuSystemHierarchyCard from "../components/architecture/MenuSystemHierarchyCard";
import MenuGroupsBoard, {
  type ArchitectSubTab,
} from "../components/architecture/MenuGroupsBoard";
import MenuMasterCatalog from "../components/architecture/MenuMasterCatalog";
import MenuSchedulingPanel from "../components/architecture/MenuSchedulingPanel";
import MenuCard from "../components/MenuCard";
import MenuTemplates from "../components/MenuTemplates";
import MenuTutorial from "../components/tutorial/MenuTutorial";

export default function MenusPage() {
  const [menus, setMenus] = useState<Menu[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<MenusWorkspaceTab>("list");
  const [showTemplates, setShowTemplates] = useState(false);

  // Estado del Arquitecto (borrador aislado para no pisar ediciones con refetches)
  const [draftMenu, setDraftMenu] = useState<Menu | null>(null);
  const [architectSubTab, setArchitectSubTab] =
    useState<ArchitectSubTab>("groups");
  const [activeGroupIndex, setActiveGroupIndex] = useState(0);
  const [isDirty, setIsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [togglingMenuId, setTogglingMenuId] = useState<string | null>(null);

  const {
    isOpen: tutorialOpen,
    openTutorial,
    closeTutorial,
    completeTutorial,
  } = useMenuTutorial("general");

  const loadWorkspaceData = useCallback(async () => {
    setLoading(true);
    try {
      const [menuRes, prodRes, recRes, invRes, promoRes] =
        await Promise.allSettled([
          getMenus(),
          getProducts(),
          getRecipes(),
          getInventory({ limit: 500 }),
          getPromotions(),
        ]);

      if (menuRes.status === "fulfilled") {
        setMenus(Array.isArray(menuRes.value) ? menuRes.value : []);
      } else {
        setError("No se pudieron cargar las cartas digitales.");
      }

      if (prodRes.status === "fulfilled") {
        setProducts(Array.isArray(prodRes.value) ? prodRes.value : []);
      }
      if (recRes.status === "fulfilled") {
        setRecipes(Array.isArray(recRes.value) ? recRes.value : []);
      }
      if (invRes.status === "fulfilled") {
        const val = invRes.value as InventoryItem[] | { items?: InventoryItem[] };
        const list = Array.isArray(val)
          ? val
          : Array.isArray(val?.items)
            ? val.items
            : [];
        setInventory(list);
      }
      if (promoRes.status === "fulfilled") {
        setPromotions(Array.isArray(promoRes.value) ? promoRes.value : []);
      }
      if (menuRes.status === "fulfilled") {
        setError(null);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error sincronizando cartas"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspaceData();
    socketService.connect();
    const onRefresh = () => {
      void loadWorkspaceData();
    };
    socketService.on("menu:created", onRefresh);
    socketService.on("menu:updated", onRefresh);
    socketService.on("menu:deleted", onRefresh);
    socketService.on("promotion:update", onRefresh);
    socketService.on("promotion:change", onRefresh);
    socketService.on("product:updated", onRefresh);
    socketService.on("recipe:updated", onRefresh);
    return () => {
      socketService.off("menu:created", onRefresh);
      socketService.off("menu:updated", onRefresh);
      socketService.off("menu:deleted", onRefresh);
      socketService.off("promotion:update", onRefresh);
      socketService.off("promotion:change", onRefresh);
      socketService.off("product:updated", onRefresh);
      socketService.off("recipe:updated", onRefresh);
    };
  }, [loadWorkspaceData]);

  const health = useMemo(
    () => computeMenuSystemHealth(menus, products, recipes, inventory),
    [menus, products, recipes, inventory]
  );

  const filteredMenus = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return menus;
    return menus.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        (m.description || "").toLowerCase().includes(q) ||
        (m.categories ?? []).some((c) => c.name.toLowerCase().includes(q))
    );
  }, [menus, search]);

  const openMenuInArchitect = useCallback((menu: Menu) => {
    setDraftMenu({
      ...menu,
      categories: (menu.categories ?? []).map((c) => ({
        ...c,
        products: [...(c.products ?? [])],
      })),
    });
    setActiveGroupIndex(0);
    setArchitectSubTab("groups");
    setIsDirty(false);
    setSaveSuccess(false);
    setActiveTab("architect");
  }, []);

  const handleTabChange = (tab: MenusWorkspaceTab) => {
    if (tab === "architect" && !draftMenu && menus.length > 0) {
      openMenuInArchitect(menus.find((m) => m.active) || menus[0]);
      return;
    }
    setActiveTab(tab);
  };

  const handleUpdateDraft = (updates: Partial<Menu>) => {
    setDraftMenu((prev) => (prev ? { ...prev, ...updates } : prev));
    setIsDirty(true);
    setSaveSuccess(false);
  };

  const handleAddGroup = (name: string) => {
    setDraftMenu((prev) => {
      if (!prev) return prev;
      const nextCats = [
        ...(prev.categories ?? []),
        { name, description: "", image: "", products: [], order: prev.categories?.length ?? 0 },
      ];
      setActiveGroupIndex(nextCats.length - 1);
      return { ...prev, categories: nextCats };
    });
    setIsDirty(true);
    setSaveSuccess(false);
  };

  const handleRemoveGroup = (index: number) => {
    setDraftMenu((prev) => {
      if (!prev) return prev;
      const nextCats = (prev.categories ?? []).filter((_, i) => i !== index);
      setActiveGroupIndex((curr) =>
        curr >= nextCats.length ? Math.max(0, nextCats.length - 1) : curr
      );
      return { ...prev, categories: nextCats };
    });
    setIsDirty(true);
    setSaveSuccess(false);
  };

  const handleAddProductToGroup = (product: Product) => {
    if (!draftMenu || !product._id) return;
    const pid = String(product._id);
    setDraftMenu((prev) => {
      if (!prev) return prev;
      const cats = [...(prev.categories ?? [])];
      if (!cats[activeGroupIndex]) return prev;
      const currentProducts = [...(cats[activeGroupIndex].products ?? [])];
      if (currentProducts.some((e) => extractProductRefId(e.product) === pid)) {
        return prev;
      }
      currentProducts.push({
        product: pid,
        price: undefined,
        available: product.available,
        featured: product.featured,
        order: currentProducts.length,
      });
      cats[activeGroupIndex] = {
        ...cats[activeGroupIndex],
        products: currentProducts,
      };
      return { ...prev, categories: cats };
    });
    setIsDirty(true);
    setSaveSuccess(false);
  };

  const handleRemoveProductFromGroup = (groupIndex: number, productId: string) => {
    setDraftMenu((prev) => {
      if (!prev) return prev;
      const cats = [...(prev.categories ?? [])];
      if (!cats[groupIndex]) return prev;
      cats[groupIndex] = {
        ...cats[groupIndex],
        products: (cats[groupIndex].products ?? []).filter(
          (e) => extractProductRefId(e.product) !== productId
        ),
      };
      return { ...prev, categories: cats };
    });
    setIsDirty(true);
    setSaveSuccess(false);
  };

  const handleSaveDraft = async () => {
    if (!draftMenu?._id) return;
    setSaving(true);
    setError(null);
    try {
      const { imageFile, ...menuPayload } = draftMenu as Menu & { imageFile?: File };
      const updated = await updateMenu(draftMenu._id, menuPayload, {
        allowEmptyCategories: true,
        imageFile,
      });
      setMenus((prev) =>
        prev.map((m) => (m._id === draftMenu._id ? { ...m, ...updated } : m))
      );
      setDraftMenu((prev) => (prev ? { ...prev, ...updated, imageFile: undefined } : prev));
      setIsDirty(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo guardar la carta"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMenu = async (id: string) => {
    try {
      await deleteMenu(id);
      setMenus((prev) => prev.filter((m) => m._id !== id));
      if (draftMenu?._id === id) {
        setDraftMenu(null);
        setActiveTab("list");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo eliminar la carta"
      );
    }
  };

  const handleToggleActive = async (menu: Menu) => {
    const id = menu._id;
    if (!id) return;
    const prevActive = menu.active;
    setTogglingMenuId(id);
    setMenus((prev) =>
      prev.map((m) => (m._id === id ? { ...m, active: !prevActive } : m))
    );
    try {
      await updateMenu(id, { ...menu, active: !prevActive }, { allowEmptyCategories: true });
      if (draftMenu?._id === id) {
        setDraftMenu((prev) => (prev ? { ...prev, active: !prevActive } : prev));
      }
    } catch (err) {
      setMenus((prev) =>
        prev.map((m) => (m._id === id ? { ...m, active: prevActive } : m))
      );
      setError(
        err instanceof Error ? err.message : "No se pudo actualizar el estado"
      );
    } finally {
      setTogglingMenuId(null);
    }
  };

  const activeMenuName =
    menus.find((m) => m.active)?.name || "Ninguna activa";

  const activeGroupName = draftMenu?.categories?.[activeGroupIndex]?.name;

  return (
    <div className="w-full space-y-4 pb-6">
      <MenuTutorial
        isOpen={tutorialOpen}
        onClose={closeTutorial}
        onComplete={completeTutorial}
      />

      <MenusTopBar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        totalMenus={health.menusTotal}
        activeMenus={health.activeMenusCount}
        totalItems={health.totalMenuItems}
        search={search}
        onSearchChange={setSearch}
        loading={loading}
        onRefresh={() => void loadWorkspaceData()}
        onOpenTutorial={openTutorial}
        onNewMenu={() => setShowTemplates(true)}
      />

      {/* KPIs conectados */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {[
          {
            label: "Cartas totales",
            value: String(health.menusTotal),
            detail: `${health.activeMenusCount} activa${health.activeMenusCount === 1 ? "" : "s"} en salón`,
            icon: Layers,
            tone: "text-[var(--dash-text)]",
            iconCls: "bg-[var(--dash-surface-subtle)] border-[var(--dash-border)] text-[var(--dash-text-secondary)]",
          },
          {
            label: "Carta activa en salón",
            value: activeMenuName,
            detail: "Publicada para QR y pedidos",
            icon: CheckCircle2,
            tone: "text-[var(--dash-success-text)]",
            iconCls: "bg-[var(--dash-success-tint)] border-[var(--dash-success-border)] text-[var(--dash-success-text)]",
          },
          {
            label: "Productos asignados",
            value: String(health.totalMenuItems),
            detail: `de ${health.productsTotal} en el catálogo`,
            icon: Boxes,
            tone: "text-[var(--dash-gold-text)]",
            iconCls: "bg-[var(--dash-gold-tint)] border-[var(--dash-gold-border)] text-[var(--dash-gold-text)]",
          },
          {
            label: "Salud de recetas",
            value: `${health.recipeCoveragePct}%`,
            detail: "Conectadas a stock real",
            icon: ClipboardCheck,
            tone:
              health.recipeCoveragePct >= 70
                ? "text-[var(--dash-success-text)]"
                : health.recipeCoveragePct >= 30
                  ? "text-[var(--dash-gold-text)]"
                  : "text-[var(--dash-danger-text)]",
            iconCls: "bg-[var(--dash-accent-tint)] border-[var(--dash-accent-border)] text-[var(--dash-accent-text)]",
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="dash-panel p-4 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-[var(--dash-text-muted)]">
                  {kpi.label}
                </p>
                <p
                  className={`mt-1 text-xl font-bold dash-tabular truncate ${kpi.tone}`}
                >
                  {kpi.value}
                </p>
                <p className="text-[11px] text-[var(--dash-text-muted)] mt-0.5 truncate">
                  {kpi.detail}
                </p>
              </div>
              <span
                className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${kpi.iconCls}`}
              >
                <Icon size={18} />
              </span>
            </div>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-xs font-medium text-[var(--dash-danger-text)]"
        >
          <AlertCircle size={14} />
          {error}
        </div>
      )}

      {/* Vista inicial: Lista de cartas */}
      {activeTab === "list" && (
        <>
          {loading && menus.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="h-52 rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface)] animate-pulse"
                />
              ))}
            </div>
          ) : filteredMenus.length === 0 ? (
            <div className="dash-panel py-14 text-center space-y-2">
              <LayoutGrid
                size={24}
                className="mx-auto text-[var(--dash-text-muted)]"
              />
              <p className="text-sm font-medium text-[var(--dash-text)]">
                No hay cartas digitales en esta vista
              </p>
              <p className="text-xs text-[var(--dash-text-muted)]">
                Crea una carta desde una plantilla curada o desde cero.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
              {filteredMenus.map((menu) => (
                <MenuCard
                  key={menu._id}
                  menu={menu}
                  recipeCoverage={computeMenuRecipeCoverage(
                    menu,
                    health.recipesByProduct,
                    health.productsById
                  )}
                  promoCount={
                    getMenuActivePromos(menu, promotions, health.productsById)
                      .length
                  }
                  onOpenArchitect={openMenuInArchitect}
                  onDelete={handleDeleteMenu}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Vista Arquitecto de 3 columnas */}
      {activeTab === "architect" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-3">
            <MenuSystemHierarchyCard
              menus={menus}
              selectedMenuId={draftMenu?._id}
              onSelectMenu={openMenuInArchitect}
              health={health}
            />
          </div>

          <div className="lg:col-span-6">
            {draftMenu ? (
              <MenuGroupsBoard
                menu={draftMenu}
                subTab={architectSubTab}
                onSubTabChange={setArchitectSubTab}
                activeGroupIndex={activeGroupIndex}
                onSelectGroupIndex={setActiveGroupIndex}
                productsById={health.productsById}
                recipesByProduct={health.recipesByProduct}
                inventoryMap={health.inventoryMap}
                onUpdateMenuDraft={handleUpdateDraft}
                onAddGroup={handleAddGroup}
                onRemoveGroup={handleRemoveGroup}
                onRemoveProductFromGroup={handleRemoveProductFromGroup}
              />
            ) : (
              <div className="dash-panel py-14 text-center text-xs text-[var(--dash-text-muted)]">
                Selecciona una carta en la columna izquierda o crea una nueva.
              </div>
            )}
          </div>

          <div className="lg:col-span-3">
            {draftMenu && (
              <MenuMasterCatalog
                menu={draftMenu}
                activeGroupName={activeGroupName}
                products={products}
                recipesByProduct={health.recipesByProduct}
                inventoryMap={health.inventoryMap}
                isDirty={isDirty}
                saving={saving}
                saveSuccess={saveSuccess}
                onAddProduct={handleAddProductToGroup}
                onSaveMenu={handleSaveDraft}
              />
            )}
          </div>
        </div>
      )}

      {/* Vista Horarios y cruce de promociones */}
      {activeTab === "scheduling" && (
        <MenuSchedulingPanel
          menus={filteredMenus}
          promotions={promotions}
          productsById={health.productsById}
          togglingMenuId={togglingMenuId}
          onToggleActive={handleToggleActive}
          onOpenArchitect={openMenuInArchitect}
        />
      )}

      {/* Modal de Plantillas */}
      {showTemplates && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[1px]">
          <MenuTemplates
            onMenuCreated={(menu) => {
              setShowTemplates(false);
              setMenus((prev) => [menu, ...prev]);
              openMenuInArchitect(menu);
            }}
            onCancel={() => setShowTemplates(false)}
          />
        </div>
      )}
    </div>
  );
}
