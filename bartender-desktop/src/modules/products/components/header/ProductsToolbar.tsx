import {
  Download,
  HelpCircle,
  LayoutGrid,
  List,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type { ProductView } from "../../store/productUiStore";

interface ProductsToolbarProps {
  totalCount: number;
  availableCount: number;
  drinkCount: number;
  foodCount: number;
  search: string;
  onSearchChange: (val: string) => void;
  view: ProductView;
  onViewChange: (view: ProductView) => void;
  showFilters: boolean;
  onToggleFilters: () => void;
  activeFilterCount: number;
  refreshing: boolean;
  onRefresh: () => void;
  onExport: () => void;
  onOpenTutorial?: () => void;
  onCreate: () => void;
}

export default function ProductsToolbar({
  totalCount,
  availableCount,
  drinkCount,
  foodCount,
  search,
  onSearchChange,
  view,
  onViewChange,
  showFilters,
  onToggleFilters,
  activeFilterCount,
  refreshing,
  onRefresh,
  onExport,
  onOpenTutorial,
  onCreate,
}: ProductsToolbarProps) {
  return (
    <div className="dash-panel p-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
      <div className="min-w-0">
        <h1 className="text-lg font-semibold tracking-tight text-[var(--dash-text)]">
          Productos
        </h1>
        <p className="text-xs text-[var(--dash-text-muted)] dash-tabular mt-0.5">
          {totalCount} productos · {availableCount} disponibles · {drinkCount} bebidas · {foodCount} comidas
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-64">
          <Search
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar nombre, categoría o tag..."
            className="w-full h-9 pl-8 pr-7 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:outline-none focus:border-[var(--dash-gold-border)]"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Limpiar búsqueda"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleFilters}
          className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-medium border transition-colors ${
            showFilters || activeFilterCount > 0
              ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
              : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
          }`}
        >
          <SlidersHorizontal size={13} />
          <span>Filtros</span>
          {activeFilterCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-[var(--dash-gold)] text-[#09090b] text-[10px] font-bold dash-tabular">
              {activeFilterCount}
            </span>
          )}
        </button>

        {/* Toggle Grilla | Tabla */}
        <div
          role="group"
          aria-label="Vista del catálogo"
          className="inline-flex items-center rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-0.5"
        >
          <button
            type="button"
            onClick={() => onViewChange("grid")}
            aria-pressed={view === "grid"}
            className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium transition-colors ${
              view === "grid"
                ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
            }`}
          >
            <LayoutGrid size={13} />
            <span>Grilla</span>
          </button>
          <button
            type="button"
            onClick={() => onViewChange("list")}
            aria-pressed={view === "list"}
            className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-medium transition-colors ${
              view === "list"
                ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
            }`}
          >
            <List size={13} />
            <span>Tabla</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          aria-label="Actualizar catálogo"
          className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] disabled:opacity-50"
        >
          <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
        </button>

        <button
          type="button"
          onClick={onExport}
          aria-label="Exportar CSV"
          className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
        >
          <Download size={14} />
        </button>

        {onOpenTutorial && (
          <button
            type="button"
            onClick={onOpenTutorial}
            aria-label="Ayuda del módulo"
            className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
          >
            <HelpCircle size={14} />
          </button>
        )}

        <button
          type="button"
          onClick={onCreate}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90 transition-opacity"
        >
          <Plus size={14} />
          <span>Nuevo producto</span>
        </button>
      </div>
    </div>
  );
}
