import {
  BarChart3,
  BookOpen,
  LayoutGrid,
  List,
  Plus,
  RefreshCw,
  Search,
  UtensilsCrossed,
  Wine,
  Workflow,
  X,
} from "lucide-react";

export type RecipesTab = "library" | "designer" | "costs";
export type StationFilter = "all" | "drink" | "food";
export type RegistryView = "grid" | "list";

interface RecipesTopBarProps {
  tab: RecipesTab;
  onTabChange: (tab: RecipesTab) => void;
  station: StationFilter;
  onStationChange: (station: StationFilter) => void;
  counts: { all: number; drink: number; food: number };
  view: RegistryView;
  onViewChange: (view: RegistryView) => void;
  search: string;
  onSearchChange: (val: string) => void;
  loading: boolean;
  onRefresh: () => void;
  onCreate: (type: "drink" | "food") => void;
}

export default function RecipesTopBar({
  tab,
  onTabChange,
  station,
  onStationChange,
  counts,
  view,
  onViewChange,
  search,
  onSearchChange,
  loading,
  onRefresh,
  onCreate,
}: RecipesTopBarProps) {
  const tabs: { id: RecipesTab; label: string; icon: typeof BookOpen }[] = [
    { id: "library", label: "Biblioteca", icon: BookOpen },
    { id: "designer", label: "Diseñador", icon: Workflow },
    { id: "costs", label: "Control de costos", icon: BarChart3 },
  ];

  return (
    <div className="dash-panel p-4 space-y-3">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0">
          <h1 className="text-lg font-semibold tracking-tight text-[var(--dash-text)]">
            Recetario y escandallos
          </h1>
          <p className="text-xs text-[var(--dash-text-muted)] dash-tabular mt-0.5">
            {counts.all} fichas técnicas · {counts.drink} barra · {counts.food} cocina
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Vistas del recetario"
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
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Actualizar recetas"
            className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>

          <button
            type="button"
            onClick={() => onCreate("drink")}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90"
          >
            <Plus size={14} />
            <span>Nueva bebida</span>
          </button>

          <button
            type="button"
            onClick={() => onCreate("food")}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-semibold border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)] hover:opacity-90"
          >
            <UtensilsCrossed size={13} />
            <span>Nuevo plato</span>
          </button>
        </div>
      </div>

      {/* Barra secundaria para Biblioteca */}
      {tab === "library" && (
        <div className="pt-3 border-t border-[var(--dash-border)] flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: "Todas", count: counts.all, icon: null },
                { id: "drink", label: "Barra", count: counts.drink, icon: Wine },
                { id: "food", label: "Cocina", count: counts.food, icon: UtensilsCrossed },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = station === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onStationChange(opt.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                    active
                      ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                      : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                  }`}
                >
                  {Icon && <Icon size={12} />}
                  <span>{opt.label}</span>
                  <span className="text-[11px] opacity-80 dash-tabular">
                    {opt.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search
                size={13}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)]"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Buscar receta o insumo..."
                className="w-full h-8 pl-8 pr-7 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:outline-none focus:border-[var(--dash-gold-border)]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            <div className="inline-flex items-center rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-0.5">
              <button
                type="button"
                onClick={() => onViewChange("grid")}
                aria-label="Vista grilla"
                aria-pressed={view === "grid"}
                className={`p-1.5 rounded-lg ${
                  view === "grid"
                    ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                    : "text-[var(--dash-text-muted)]"
                }`}
              >
                <LayoutGrid size={14} />
              </button>
              <button
                type="button"
                onClick={() => onViewChange("list")}
                aria-label="Vista tabla"
                aria-pressed={view === "list"}
                className={`p-1.5 rounded-lg ${
                  view === "list"
                    ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                    : "text-[var(--dash-text-muted)]"
                }`}
              >
                <List size={14} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
