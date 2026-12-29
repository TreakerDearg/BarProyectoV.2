import { CalendarClock, Clock, Loader2, Tag, Workflow } from "lucide-react";
import type { Menu } from "../../../../types/menu";
import type { Product } from "../../../../types/product";
import type { Promotion } from "../../../promotions/types/promotion";
import { getMenuActivePromos } from "../../utils/menuArchitectureHelpers";

interface MenuSchedulingPanelProps {
  menus: Menu[];
  promotions: Promotion[];
  productsById: Map<string, Product>;
  togglingMenuId: string | null;
  onToggleActive: (menu: Menu) => void;
  onOpenArchitect: (menu: Menu) => void;
}

const DAY_LABELS: Record<string, string> = {
  monday: "Lun",
  tuesday: "Mar",
  wednesday: "Mié",
  thursday: "Jue",
  friday: "Vie",
  saturday: "Sáb",
  sunday: "Dom",
};

export default function MenuSchedulingPanel({
  menus,
  promotions,
  productsById,
  togglingMenuId,
  onToggleActive,
  onOpenArchitect,
}: MenuSchedulingPanelProps) {
  return (
    <div className="space-y-3">
      {menus.length === 0 ? (
        <div className="dash-panel py-12 text-center space-y-2">
          <CalendarClock size={22} className="mx-auto text-[var(--dash-text-muted)]" />
          <p className="text-sm font-medium text-[var(--dash-text)]">
            Aún no hay cartas configuradas
          </p>
          <p className="text-xs text-[var(--dash-text-muted)]">
            Crea una carta para definir franjas horarias y vincular promociones.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {menus.map((menu) => {
            const id = menu._id || "";
            const isToggling = togglingMenuId === id;
            const promos = getMenuActivePromos(menu, promotions, productsById);
            const hasHours = Boolean(
              menu.availableHours?.start && menu.availableHours?.end
            );
            const days = (menu.availableDays ?? []).map(
              (d) => DAY_LABELS[d.toLowerCase()] || d.slice(0, 3)
            );

            return (
              <article key={id} className="dash-panel p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[var(--dash-text)] truncate">
                      {menu.name}
                    </h3>
                    <p className="text-xs text-[var(--dash-text-muted)] mt-0.5">
                      {menu.categories?.length ?? 0} grupos ·{" "}
                      {menu.isPublic ? "Pública en QR" : "Solo uso interno"}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={menu.active}
                    disabled={isToggling}
                    onClick={() => onToggleActive(menu)}
                    className="inline-flex items-center gap-2 text-xs font-medium text-[var(--dash-text-secondary)] shrink-0 disabled:opacity-50"
                  >
                    <span
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
                        menu.active
                          ? "border-[var(--dash-success-border)] bg-[var(--dash-success)]"
                          : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]"
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                          menu.active ? "translate-x-[18px]" : "translate-x-[2px]"
                        }`}
                      />
                    </span>
                    {isToggling ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <span>{menu.active ? "Activa" : "Pausada"}</span>
                    )}
                  </button>
                </div>

                {/* Franja horaria */}
                <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <Clock size={14} className="text-[var(--dash-gold-text)] shrink-0" />
                    <span className="dash-tabular font-medium text-[var(--dash-text)]">
                      {hasHours
                        ? `${menu.availableHours!.start} a ${menu.availableHours!.end}`
                        : "Todo el día"}
                    </span>
                  </div>
                  <span className="text-[11px] text-[var(--dash-text-muted)]">
                    {days.length > 0 ? days.join(", ") : "Todos los días"}
                  </span>
                </div>

                {/* Promociones vinculadas */}
                <div className="space-y-1.5">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--dash-text-muted)]">
                    <Tag size={12} />
                    Promociones activas que aplican
                  </p>
                  {promos.length === 0 ? (
                    <p className="text-xs text-[var(--dash-text-muted)]">
                      Sin promociones vigentes en esta carta.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {promos.map((promo) => (
                        <span
                          key={promo._id}
                          className="px-2 py-0.5 rounded-full text-[11px] font-medium border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                        >
                          {promo.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-[var(--dash-border)] flex justify-end">
                  <button
                    type="button"
                    onClick={() => onOpenArchitect(menu)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-gold-text)] hover:border-[var(--dash-gold-border)]"
                  >
                    <Workflow size={13} />
                    Ajustar en arquitecto
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
