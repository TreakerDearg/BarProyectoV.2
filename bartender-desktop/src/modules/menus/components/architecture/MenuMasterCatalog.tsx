import { useMemo, useState } from "react";
import {
  Check,
  Loader2,
  Plus,
  Save,
  Search,
  UtensilsCrossed,
  Wine,
} from "lucide-react";
import type { Menu } from "../../../../types/menu";
import type { Product } from "../../../../types/product";
import type { Recipe } from "../../../recipes/types/recipe";
import type { InventoryItem } from "../../../inventory/types/inventory";
import {
  formatMenuPrice,
  formatNaturalLabel,
  getMenuProductIds,
  getProductStockBadge,
} from "../../utils/menuArchitectureHelpers";

type CatalogFilter = "all" | "drink" | "food" | "unassigned";

interface MenuMasterCatalogProps {
  menu: Menu;
  activeGroupName?: string;
  products: Product[];
  recipesByProduct: Map<string, Recipe>;
  inventoryMap: Map<string, InventoryItem>;
  isDirty: boolean;
  saving: boolean;
  saveSuccess: boolean;
  onAddProduct: (product: Product) => void;
  onSaveMenu: () => void;
}

export default function MenuMasterCatalog({
  menu,
  activeGroupName,
  products,
  recipesByProduct,
  inventoryMap,
  isDirty,
  saving,
  saveSuccess,
  onAddProduct,
  onSaveMenu,
}: MenuMasterCatalogProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<CatalogFilter>("all");

  const assignedSet = useMemo(() => new Set(getMenuProductIds(menu)), [menu]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const pid = p._id ? String(p._id) : "";
      if (filter === "drink" && p.type !== "drink") return false;
      if (filter === "food" && p.type !== "food") return false;
      if (filter === "unassigned" && assignedSet.has(pid)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.category || "").toLowerCase().includes(q)
      );
    });
  }, [products, filter, assignedSet, search]);

  return (
    <div className="dash-panel p-4 flex flex-col gap-3 sticky top-4">
      <div className="space-y-1">
        <h2 className="text-xs font-semibold text-[var(--dash-text)]">
          Catálogo maestro
        </h2>
        <p className="text-[11px] text-[var(--dash-text-muted)]">
          {activeGroupName
            ? `Agregar rápido a "${formatNaturalLabel(activeGroupName)}"`
            : "Crea un grupo primero para agregar ítems."}
        </p>
      </div>

      {/* Buscador */}
      <div className="relative">
        <Search
          size={13}
          className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)]"
        />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar producto..."
          className="w-full h-8 pl-8 pr-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:outline-none focus:border-[var(--dash-gold-border)]"
        />
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap gap-1">
        {(
          [
            { id: "all", label: "Todos" },
            { id: "drink", label: "Bebidas" },
            { id: "food", label: "Comidas" },
            { id: "unassigned", label: "Sin asignar" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id)}
            className={`px-2 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
              filter === t.id
                ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Lista de productos */}
      <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-0.5">
        {filtered.length === 0 ? (
          <p className="text-xs text-[var(--dash-text-muted)] py-6 text-center">
            No hay productos que coincidan.
          </p>
        ) : (
          filtered.map((product) => {
            const pid = product._id ? String(product._id) : "";
            const inMenu = assignedSet.has(pid);
            const stock = getProductStockBadge(
              product,
              recipesByProduct,
              inventoryMap
            );
            const effectivePrice = product.dynamicPrice ?? product.price ?? 0;

            return (
              <div
                key={pid}
                className="flex items-center gap-2 p-2 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]"
              >
                <div
                  className={`h-7 w-7 rounded-lg border flex items-center justify-center shrink-0 ${
                    product.type === "food"
                      ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                      : "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                  }`}
                >
                  {product.type === "food" ? (
                    <UtensilsCrossed size={12} />
                  ) : (
                    <Wine size={12} />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[var(--dash-text)] truncate">
                    {formatNaturalLabel(product.name)}
                  </p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[11px] font-semibold text-[var(--dash-text-secondary)] dash-tabular">
                      {formatMenuPrice(effectivePrice)}
                    </span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[9px] font-semibold border ${
                        stock.status === "ok"
                          ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                          : stock.status === "low"
                            ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                            : stock.status === "out"
                              ? "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]"
                              : "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-muted)]"
                      }`}
                    >
                      {stock.label}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!activeGroupName}
                  onClick={() => onAddProduct(product)}
                  aria-label={`Agregar ${product.name}`}
                  title={inMenu ? "Ya está en esta carta (agregar al grupo activo)" : "Agregar al grupo activo"}
                  className={`h-7 w-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors disabled:opacity-40 ${
                    inMenu
                      ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                      : "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text)] hover:border-[var(--dash-gold-border)] hover:text-[var(--dash-gold-text)]"
                  }`}
                >
                  {inMenu ? <Check size={13} /> : <Plus size={13} />}
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Footer sticky de guardado */}
      <div className="pt-2.5 border-t border-[var(--dash-border)] space-y-2">
        {isDirty && !saveSuccess && (
          <p className="text-[11px] font-medium text-[var(--dash-gold-text)]">
            Tienes cambios sin guardar en esta carta.
          </p>
        )}
        {saveSuccess && (
          <p className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--dash-success-text)]">
            <Check size={12} />
            Carta guardada correctamente.
          </p>
        )}
        <button
          type="button"
          disabled={saving}
          onClick={onSaveMenu}
          className="w-full h-9 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90 disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
        >
          {saving ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Save size={14} />
          )}
          {saving ? "Guardando..." : "Guardar carta"}
        </button>
      </div>
    </div>
  );
}
