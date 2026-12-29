import { Check, Layers, Plus, Search, ShoppingCart, Sparkles, Utensils, Wine, X } from "lucide-react";
import type { Menu } from "../../../menus/types/menu";
import type { Product } from "../../../../types/product";
import { formatNaturalTitle } from "../../utils/orderFormatters";

export type CatalogCategory = "all" | "food" | "drink" | "menu";
export type DietaryFilter = "vegan" | "vegetarian" | "gluten-free" | null;

export interface CartSummaryLookup {
  getProductCount: (productId: string) => number;
  getMenuCount: (menuId: string) => number;
  getVariantCount: (productId: string) => number;
}

interface OrderCatalogGridProps {
  activeCategory: CatalogCategory;
  onCategoryChange: (cat: CatalogCategory) => void;
  activeDietary: DietaryFilter;
  onDietaryChange: (diet: DietaryFilter) => void;
  search: string;
  onSearchChange: (q: string) => void;
  products: Product[];
  menus: Menu[];
  tableNumber: number;
  hasTable: boolean;
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
  onSelectMenu: (menu: Menu) => void;
  lookup: CartSummaryLookup;
}

const CATEGORIES: { value: CatalogCategory; label: string; icon: typeof ShoppingCart }[] = [
  { value: "all", label: "Todos", icon: ShoppingCart },
  { value: "food", label: "Comida", icon: Utensils },
  { value: "drink", label: "Bebidas", icon: Wine },
  { value: "menu", label: "Menús", icon: Layers },
];

const DIETARY_CHIPS: { value: DietaryFilter; label: string }[] = [
  { value: null, label: "Todos" },
  { value: "vegan", label: "Vegano" },
  { value: "vegetarian", label: "Vegetariano" },
  { value: "gluten-free", label: "Sin gluten" },
];

const DIETARY_SHORT: Record<string, string> = {
  vegan: "Vegano",
  vegetarian: "Vegetariano",
  "gluten-free": "Sin gluten",
  "dairy-free": "Sin lácteos",
};

export default function OrderCatalogGrid({
  activeCategory,
  onCategoryChange,
  activeDietary,
  onDietaryChange,
  search,
  onSearchChange,
  products,
  menus,
  tableNumber,
  hasTable,
  onClose,
  onSelectProduct,
  onSelectMenu,
  lookup,
}: OrderCatalogGridProps) {
  return (
    <div className="flex flex-[3] flex-col min-w-0 border-b lg:border-b-0 lg:border-r border-[var(--dash-border)]">
      {/* Cabecera */}
      <div className="space-y-3 border-b border-[var(--dash-border)] px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[var(--dash-text)]">
              Nueva comanda
            </h2>
            {hasTable && (
              <p className="text-xs text-[var(--dash-text-muted)] dash-tabular">
                Mesa {String(tableNumber).padStart(2, "0")} · Sesión activa
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar nueva comanda"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Categorías */}
        <div className="grid grid-cols-4 gap-1 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-1">
          {CATEGORIES.map(({ value, label, icon: Icon }) => {
            const active = activeCategory === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => onCategoryChange(value)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors min-h-[34px] ${
                  active
                    ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                    : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Filtros dietéticos + búsqueda */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {DIETARY_CHIPS.map(({ value, label }) => {
              const active = activeDietary === value;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => onDietaryChange(value)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors min-h-[30px] ${
                    active
                      ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                      : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--dash-text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar producto o categoría..."
              aria-label="Buscar en carta"
              className="h-9 w-full rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] pl-8 pr-3 text-xs sm:text-sm text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:border-[var(--dash-accent)] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Grilla */}
      <div className="flex-1 overflow-y-auto p-5 dash-scrollbar">
        {activeCategory === "menu" ? (
          menus.length === 0 ? (
            <EmptyCatalog text="No hay menús activos que coincidan con el filtro." />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {menus.map((m) => {
                const count = m._id ? lookup.getMenuCount(m._id) : 0;
                return (
                  <button
                    key={m._id}
                    type="button"
                    onClick={() => onSelectMenu(m)}
                    className="group relative flex flex-col gap-2 rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] p-4 text-left hover:brightness-110 transition-all"
                  >
                    {count > 0 && (
                      <span className="absolute right-2.5 top-2.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--dash-gold)] px-1 text-[11px] font-bold text-[#09090B] dash-tabular">
                        {count}
                      </span>
                    )}
                    <div className="flex items-center justify-between text-[var(--dash-gold-text)]">
                      <Check className="h-4 w-4" />
                      <Plus className="h-4 w-4 opacity-50 group-hover:opacity-100" />
                    </div>
                    <p className="text-[11px] font-medium text-[var(--dash-text-muted)]">Menú</p>
                    <h4 className="text-sm font-bold text-[var(--dash-text)] line-clamp-2">
                      {formatNaturalTitle(m.name)}
                    </h4>
                  </button>
                );
              })}
            </div>
          )
        ) : products.length === 0 ? (
          <EmptyCatalog text="No encontramos productos para esta búsqueda." />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {products.map((product) => {
              const isFood = product.type === "food";
              const inTicket = product._id ? lookup.getProductCount(product._id) : 0;
              const variantCount = product._id ? lookup.getVariantCount(product._id) : 0;
              const basePrice = Number(product.price || 0);
              const effectivePrice = Number(product.dynamicPrice ?? basePrice);
              const hasPriceDelta = Math.abs(effectivePrice - basePrice) >= 0.01;
              const promo = product.activePromotion;
              const promoBadge = promo
                ? promo.type === "PERCENT"
                  ? `-${promo.value}%`
                  : promo.type === "FLAT"
                    ? `-$${promo.value.toLocaleString("es-AR")}`
                    : promo.type === "2X1"
                      ? "2×1"
                      : "Promo"
                : null;

              return (
                <button
                  key={product._id}
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="group relative flex flex-col gap-2 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-4 text-left hover:border-[var(--dash-accent-border)] hover:bg-[var(--dash-surface-hover)] transition-colors"
                >
                  {inTicket > 0 && (
                    <span className="absolute right-2.5 top-2.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--dash-accent)] px-1 text-[11px] font-bold text-[var(--dash-on-accent)] dash-tabular">
                      {inTicket}
                    </span>
                  )}

                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border ${
                        isFood
                          ? "border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)]"
                          : "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                      }`}
                    >
                      {isFood ? <Utensils className="h-3.5 w-3.5" /> : <Wine className="h-3.5 w-3.5" />}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {promoBadge && (
                        <span className="rounded-md border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--dash-success-text)] dash-tabular">
                          {promoBadge}
                        </span>
                      )}
                      <Plus className="h-4 w-4 text-[var(--dash-text-muted)] opacity-40 group-hover:opacity-100 group-hover:text-[var(--dash-accent-text)] transition-opacity" />
                    </div>
                  </div>

                  <p className="text-[11px] font-medium text-[var(--dash-text-muted)] truncate">
                    {formatNaturalTitle(product.category)}
                  </p>

                  <h4 className="text-sm font-bold text-[var(--dash-text)] leading-snug line-clamp-2">
                    {formatNaturalTitle(product.name)}
                  </h4>

                  <div className="flex flex-wrap gap-1">
                    {variantCount > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] px-2 py-0.5 text-[11px] font-medium text-[var(--dash-accent-text)]">
                        <Sparkles className="h-3 w-3" />
                        {variantCount} {variantCount === 1 ? "variante" : "variantes"}
                      </span>
                    )}
                    {product.dietaryRestrictions?.slice(0, 1).map((dr) => (
                      <span
                        key={dr}
                        className="rounded-md border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--dash-success-text)]"
                      >
                        {DIETARY_SHORT[dr] || dr}
                      </span>
                    ))}
                  </div>

                  <div className="mt-auto pt-1 flex items-baseline gap-2">
                    <span className="text-base font-bold text-[var(--dash-text)] dash-tabular">
                      ${effectivePrice.toLocaleString("es-AR")}
                    </span>
                    {hasPriceDelta && (
                      <span className="text-xs text-[var(--dash-text-muted)] line-through dash-tabular">
                        ${basePrice.toLocaleString("es-AR")}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function EmptyCatalog({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-center">
      <ShoppingCart className="h-7 w-7 text-[var(--dash-text-muted)] opacity-50" />
      <p className="mt-2.5 text-sm text-[var(--dash-text-muted)]">{text}</p>
    </div>
  );
}
