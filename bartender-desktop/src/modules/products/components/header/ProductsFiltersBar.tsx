import { ArrowUpDown, UtensilsCrossed, Wine } from "lucide-react";
import type {
  ProductSortBy,
  ProductTypeFilter,
} from "../../store/productUiStore";
import { formatNaturalTitle } from "../../utils/productFormatters";

interface CategoryEntry {
  name: string;
  count: number;
  type: "drink" | "food";
}

interface ProductsFiltersBarProps {
  typeFilter: ProductTypeFilter;
  onTypeFilterChange: (f: ProductTypeFilter) => void;
  counts: {
    all: number;
    drink: number;
    food: number;
    unavailable: number;
  };
  categories: CategoryEntry[];
  activeCategory: string;
  onCategoryChange: (cat: string) => void;
  sortBy: ProductSortBy;
  onSortChange: (sort: ProductSortBy) => void;
  showExpanded: boolean;
}

export default function ProductsFiltersBar({
  typeFilter,
  onTypeFilterChange,
  counts,
  categories,
  activeCategory,
  onCategoryChange,
  sortBy,
  onSortChange,
  showExpanded,
}: ProductsFiltersBarProps) {
  const tabs: { id: ProductTypeFilter; label: string; count: number }[] = [
    { id: "all", label: "Todos", count: counts.all },
    { id: "drink", label: "Bebidas", count: counts.drink },
    { id: "food", label: "Comidas", count: counts.food },
    { id: "unavailable", label: "No disponibles", count: counts.unavailable },
  ];

  return (
    <div className="space-y-2.5">
      <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {tabs.map((tab) => {
            const active = typeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTypeFilterChange(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                  active
                    ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                    : "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                }`}
              >
                <span>{tab.label}</span>
                <span className="text-[11px] opacity-80 dash-tabular">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <ArrowUpDown size={13} className="text-[var(--dash-text-muted)] shrink-0" />
          <label htmlFor="products-sort" className="sr-only">
            Ordenar productos
          </label>
          <select
            id="products-sort"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as ProductSortBy)}
            className="h-8 px-2.5 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs text-[var(--dash-text)] focus:outline-none focus:border-[var(--dash-gold-border)]"
          >
            <option value="name_asc">Nombre (A-Z)</option>
            <option value="price_desc">Precio (mayor a menor)</option>
            <option value="price_asc">Precio (menor a mayor)</option>
            <option value="margin_desc">Margen (mayor a menor)</option>
            <option value="margin_asc">Margen (menor a mayor)</option>
          </select>
        </div>
      </div>

      {/* Categorías */}
      {(showExpanded || categories.length > 0) && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => onCategoryChange("")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border shrink-0 transition-colors ${
              activeCategory === ""
                ? "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]"
                : "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
            }`}
          >
            Todas las categorías
          </button>

          {categories.map((cat) => {
            const active = activeCategory === cat.name;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => onCategoryChange(active ? "" : cat.name)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border shrink-0 transition-colors ${
                  active
                    ? "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]"
                    : "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                }`}
              >
                {cat.type === "drink" ? (
                  <Wine size={11} className="shrink-0" />
                ) : (
                  <UtensilsCrossed size={11} className="shrink-0" />
                )}
                <span>{formatNaturalTitle(cat.name)}</span>
                <span className="opacity-70 dash-tabular">{cat.count}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
