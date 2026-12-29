import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  Boxes,
  CheckCircle2,
  Layers,
  Package,
  UtensilsCrossed,
} from "lucide-react";
import type { Menu } from "../../../../types/menu";

interface MenuSystemHierarchyCardProps {
  menus: Menu[];
  selectedMenuId?: string;
  onSelectMenu: (menu: Menu) => void;
  health: {
    inventoryTotal: number;
    inventoryLow: number;
    inventoryOut: number;
    inventoryHealthyPct: number;
    recipesTotal: number;
    productsTotal: number;
    menusTotal: number;
    activeMenusCount: number;
    recipeCoveragePct: number;
    stockReadyPct: number;
  };
}

export default function MenuSystemHierarchyCard({
  menus,
  selectedMenuId,
  onSelectMenu,
  health,
}: MenuSystemHierarchyCardProps) {
  const navigate = useNavigate();

  const nodes = [
    {
      label: "Insumos en inventario",
      meta: `${health.inventoryTotal} SKUs${health.inventoryOut > 0 ? ` · ${health.inventoryOut} agotados` : ""}`,
      icon: Boxes,
      to: "/inventory",
      tone: "text-[var(--dash-accent-text)] bg-[var(--dash-accent-tint)] border-[var(--dash-accent-border)]",
      indent: "ml-0",
    },
    {
      label: "Recetas",
      meta: `${health.recipesTotal} formulaciones`,
      icon: BookOpen,
      to: "/recipes",
      tone: "text-[var(--dash-success-text)] bg-[var(--dash-success-tint)] border-[var(--dash-success-border)]",
      indent: "ml-3",
    },
    {
      label: "Productos",
      meta: `${health.productsTotal} vendibles`,
      icon: Package,
      to: "/products",
      tone: "text-[var(--dash-gold-text)] bg-[var(--dash-gold-tint)] border-[var(--dash-gold-border)]",
      indent: "ml-6",
    },
    {
      label: "Cartas activas",
      meta: `${health.activeMenusCount} de ${health.menusTotal} publicadas`,
      icon: UtensilsCrossed,
      to: null,
      tone: "text-[var(--dash-text)] bg-[var(--dash-surface-subtle)] border-[var(--dash-border)]",
      indent: "ml-9",
    },
  ];

  return (
    <div className="space-y-3">
      {/* Jerarquía del sistema */}
      <section className="dash-panel p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-[var(--dash-text)]">
            Jerarquía del sistema
          </h2>
          <Layers size={14} className="text-[var(--dash-text-muted)]" />
        </div>

        <div className="space-y-2">
          {nodes.map((node) => {
            const Icon = node.icon;
            const Wrapper = node.to ? "button" : "div";
            return (
              <Wrapper
                key={node.label}
                type={node.to ? "button" : undefined}
                onClick={node.to ? () => navigate(node.to!) : undefined}
                className={`${node.indent} w-[calc(100%-var(--i,0px))] flex items-center gap-2.5 p-2 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-left transition-colors ${
                  node.to ? "hover:border-[var(--dash-gold-border)] cursor-pointer" : ""
                }`}
              >
                <span
                  className={`h-7 w-7 rounded-lg border flex items-center justify-center shrink-0 ${node.tone}`}
                >
                  <Icon size={13} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[var(--dash-text)] truncate">
                    {node.label}
                  </p>
                  <p className="text-[11px] text-[var(--dash-text-muted)] dash-tabular truncate">
                    {node.meta}
                  </p>
                </div>
              </Wrapper>
            );
          })}
        </div>
      </section>

      {/* Salud del sistema */}
      <section className="dash-panel p-4 space-y-3">
        <h2 className="text-xs font-semibold text-[var(--dash-text)]">
          Salud operativa
        </h2>

        <div className="space-y-2.5 text-xs">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[var(--dash-text-muted)]">Stock disponible</span>
              <span className="font-semibold text-[var(--dash-success-text)] dash-tabular">
                {health.inventoryHealthyPct}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[var(--dash-surface-subtle)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--dash-success)] transition-all"
                style={{ width: `${health.inventoryHealthyPct}%` }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[var(--dash-text-muted)]">
                Recetas vinculadas
              </span>
              <span className="font-semibold text-[var(--dash-gold-text)] dash-tabular">
                {health.recipeCoveragePct}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[var(--dash-surface-subtle)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--dash-gold)] transition-all"
                style={{ width: `${health.recipeCoveragePct}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Selector de cartas */}
      <section className="dash-panel p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-[var(--dash-text)]">
            Cartas registradas
          </h2>
          <span className="text-[11px] font-medium text-[var(--dash-text-muted)] dash-tabular">
            {menus.length}
          </span>
        </div>

        <div className="space-y-1.5 max-h-64 overflow-y-auto pr-0.5">
          {menus.map((menu) => {
            const active = selectedMenuId === menu._id;
            const count = (menu.categories ?? []).reduce(
              (acc, c) => acc + (c.products?.length ?? 0),
              0
            );
            return (
              <button
                key={menu._id}
                type="button"
                onClick={() => onSelectMenu(menu)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-colors ${
                  active
                    ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                    : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
                }`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{menu.name}</p>
                  <p className="text-[11px] opacity-80 dash-tabular">
                    {menu.categories?.length ?? 0} grupos · {count} ítems
                  </p>
                </div>
                {menu.active && (
                  <CheckCircle2
                    size={13}
                    className="text-[var(--dash-success-text)] shrink-0"
                    aria-label="Activa"
                  />
                )}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
