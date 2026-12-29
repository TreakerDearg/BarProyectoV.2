import {
  BarChart3,
  Download,
  HelpCircle,
  LayoutGrid,
  List,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShoppingCart,
  X,
} from "lucide-react";
import type { InventoryTab, InventoryView } from "../../store/inventoryUiStore";

interface InventoryTopBarProps {
  tab: InventoryTab;
  onTabChange: (tab: InventoryTab) => void;
  view: InventoryView;
  onViewChange: (view: InventoryView) => void;
  totalCount: number;
  alertCount: number;
  search: string;
  onSearchChange: (val: string) => void;
  loading: boolean;
  onRefresh: () => void;
  onExport: () => void;
  onOpenTutorial: () => void;
  onCreate: () => void;
}

export default function InventoryTopBar({
  tab,
  onTabChange,
  view,
  onViewChange,
  totalCount,
  alertCount,
  search,
  onSearchChange,
  loading,
  onRefresh,
  onExport,
  onOpenTutorial,
  onCreate,
}: InventoryTopBarProps) {
  const tabs: { id: InventoryTab; label: string; icon: typeof Package; badge?: number }[] = [
    { id: "stock", label: "Existencias", icon: Package },
    { id: "restock", label: "Reposición", icon: ShoppingCart, badge: alertCount > 0 ? alertCount : undefined },
    { id: "analytics", label: "Análisis", icon: BarChart3 },
  ];

  return (
    <div className="dash-panel p-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
      <div className="min-w-0">
        <h1 className="text-lg font-semibold tracking-tight text-[var(--dash-text)]">
          Inventario
        </h1>
        <p className="text-xs text-[var(--dash-text-muted)] dash-tabular mt-0.5">
          {totalCount} insumos registrados
          {alertCount > 0 ? ` · ${alertCount} requieren atención` : " · stock saludable"}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* Tabs principales */}
        <div
          role="tablist"
          aria-label="Secciones de inventario"
          className="inline-flex items-center rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-0.5"
        >
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onTabChange(t.id)}
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium transition-colors ${
                  active
                    ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                    : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
                }`}
              >
                <Icon size={13} />
                <span>{t.label}</span>
                {t.badge !== undefined && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[var(--dash-danger)] text-white text-[10px] font-bold dash-tabular leading-none">
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Buscador */}
        {tab === "stock" && (
          <div className="relative w-full sm:w-56">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)]"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar insumo, rubro o proveedor..."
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
        )}

        {/* Toggle Tabla | Grilla */}
        {tab === "stock" && (
          <div
            role="group"
            aria-label="Vista de existencias"
            className="inline-flex items-center rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-0.5"
          >
            <button
              type="button"
              onClick={() => onViewChange("list")}
              aria-pressed={view === "list"}
              className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-medium ${
                view === "list"
                  ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                  : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
              }`}
            >
              <List size={13} />
              <span className="hidden sm:inline">Tabla</span>
            </button>
            <button
              type="button"
              onClick={() => onViewChange("grid")}
              aria-pressed={view === "grid"}
              className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-medium ${
                view === "grid"
                  ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                  : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
              }`}
            >
              <LayoutGrid size={13} />
              <span className="hidden sm:inline">Grilla</span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          aria-label="Actualizar inventario"
          className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
        </button>

        <button
          type="button"
          onClick={onExport}
          aria-label="Exportar inventario CSV"
          className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
        >
          <Download size={14} />
        </button>

        <button
          type="button"
          onClick={onOpenTutorial}
          aria-label="Ayuda del módulo"
          className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
        >
          <HelpCircle size={14} />
        </button>

        <button
          type="button"
          onClick={onCreate}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90"
        >
          <Plus size={14} />
          <span>Nuevo insumo</span>
        </button>
      </div>
    </div>
  );
}
