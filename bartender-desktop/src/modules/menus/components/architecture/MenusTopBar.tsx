import {
  CalendarClock,
  HelpCircle,
  Layers,
  LayoutGrid,
  Plus,
  RefreshCw,
  Search,
  Workflow,
  X,
} from "lucide-react";

export type MenusWorkspaceTab = "list" | "architect" | "scheduling";

interface MenusTopBarProps {
  activeTab: MenusWorkspaceTab;
  onTabChange: (tab: MenusWorkspaceTab) => void;
  totalMenus: number;
  activeMenus: number;
  totalItems: number;
  search: string;
  onSearchChange: (val: string) => void;
  loading: boolean;
  onRefresh: () => void;
  onOpenTutorial: () => void;
  onNewMenu: () => void;
}

export default function MenusTopBar({
  activeTab,
  onTabChange,
  totalMenus,
  activeMenus,
  totalItems,
  search,
  onSearchChange,
  loading,
  onRefresh,
  onOpenTutorial,
  onNewMenu,
}: MenusTopBarProps) {
  const tabs: { id: MenusWorkspaceTab; label: string; icon: typeof Layers }[] = [
    { id: "list", label: "Cartas", icon: LayoutGrid },
    { id: "architect", label: "Arquitecto", icon: Workflow },
    { id: "scheduling", label: "Horarios", icon: CalendarClock },
  ];

  return (
    <div className="dash-panel p-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
      <div className="min-w-0">
        <h1 className="text-lg font-semibold tracking-tight text-[var(--dash-text)]">
          Cartas digitales
        </h1>
        <p className="text-xs text-[var(--dash-text-muted)] dash-tabular mt-0.5">
          {totalMenus} {totalMenus === 1 ? "carta" : "cartas"} · {activeMenus} activa{activeMenus === 1 ? "" : "s"} en salón · {totalItems} productos asignados
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* Tabs principales */}
        <div
          role="tablist"
          aria-label="Vistas de cartas digitales"
          className="inline-flex items-center rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-0.5"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onTabChange(tab.id)}
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium transition-colors ${
                  active
                    ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                    : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
                }`}
              >
                <Icon size={13} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Buscador */}
        <div className="relative w-full sm:w-56">
          <Search
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar carta o grupo..."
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
          onClick={onRefresh}
          disabled={loading}
          aria-label="Actualizar cartas"
          className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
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
          onClick={onNewMenu}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90 transition-opacity"
        >
          <Plus size={14} />
          <span>Nueva carta</span>
        </button>
      </div>
    </div>
  );
}
