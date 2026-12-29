import { useState, memo } from "react";
import {
  Check,
  Clock,
  Copy,
  Layers,
  Martini,
  Star,
  Tag,
  Trash2,
  Utensils,
  Workflow,
} from "lucide-react";
import type { Menu } from "../../../types/menu";

interface MenuCardProps {
  menu: Menu;
  recipeCoverage?: { linked: number; total: number; percent: number };
  promoCount?: number;
  onOpenArchitect: (menu: Menu) => void;
  onDelete: (id: string) => void;
}

function MenuCard({
  menu,
  recipeCoverage,
  promoCount = 0,
  onOpenArchitect,
  onDelete,
}: MenuCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copied, setCopied] = useState(false);

  const totalProducts = (menu.categories ?? []).reduce(
    (acc, cat) => acc + (cat.products?.length ?? 0),
    0
  );
  const totalCategories = menu.categories?.length ?? 0;

  const typeMeta =
    menu.type === "drink"
      ? {
          label: "Mixología",
          icon: Martini,
          cls: "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]",
        }
      : menu.type === "food"
        ? {
            label: "Gastronomía",
            icon: Utensils,
            cls: "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]",
          }
        : {
            label: "Mixta",
            icon: Layers,
            cls: "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]",
          };
  const TypeIcon = typeMeta.icon;

  const handleCopyLink = async () => {
    const slug = menu.slug || menu._id || "";
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/menu/${slug}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <article
      onClick={() => onOpenArchitect(menu)}
      className="dash-panel group flex flex-col justify-between overflow-hidden cursor-pointer transition-colors hover:border-[var(--dash-gold-border)]"
    >
      {/* Solo mostrar portada 16:9 cuando existe imagen real */}
      {menu.image ? (
        <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]">
          <img
            src={menu.image}
            alt={menu.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>
      ) : null}

      <div className="p-4 flex flex-col flex-1 gap-3">
        {/* Cabecera */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${typeMeta.cls}`}
            >
              <TypeIcon size={11} />
              {typeMeta.label}
            </span>
            {menu.isPublic && (
              <span className="px-2 py-0.5 rounded-full text-[11px] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]">
                Pública QR
              </span>
            )}
            {menu.featured && (
              <Star
                size={13}
                className="text-[var(--dash-gold-text)] fill-current"
                aria-label="Destacada"
              />
            )}
          </div>

          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-medium border shrink-0 ${
              menu.active
                ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
            }`}
          >
            {menu.active ? "Activa" : "Borrador"}
          </span>
        </div>

        {/* Título y descripción */}
        <div>
          <h3 className="text-base font-semibold text-[var(--dash-text)] leading-snug">
            {menu.name}
          </h3>
          {menu.description && (
            <p className="text-xs text-[var(--dash-text-muted)] mt-0.5 line-clamp-2">
              {menu.description}
            </p>
          )}
        </div>

        {/* Chips de categorías (máx 3) */}
        {(menu.categories?.length ?? 0) > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {menu.categories.slice(0, 3).map((cat, idx) => (
              <span
                key={`${cat.name}-${idx}`}
                className="px-2 py-0.5 rounded-lg text-[11px] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] dash-tabular"
              >
                {cat.name} ({cat.products?.length ?? 0})
              </span>
            ))}
            {menu.categories.length > 3 && (
              <span className="px-2 py-0.5 rounded-lg text-[11px] text-[var(--dash-text-muted)]">
                +{menu.categories.length - 3} más
              </span>
            )}
          </div>
        )}

        {/* Métricas reales */}
        <div className="grid grid-cols-3 gap-2 pt-2.5 mt-auto border-t border-[var(--dash-border)]">
          <div>
            <p className="text-[10px] text-[var(--dash-text-muted)]">Productos</p>
            <p className="text-sm font-bold text-[var(--dash-text)] dash-tabular">
              {totalProducts}
            </p>
          </div>
          <div>
            <p className="text-[10px] text-[var(--dash-text-muted)]">Grupos</p>
            <p className="text-sm font-bold text-[var(--dash-text)] dash-tabular">
              {totalCategories}
            </p>
          </div>
          <div>
            <p className="text-[10px] text-[var(--dash-text-muted)]">Recetas</p>
            <p
              className={`text-sm font-bold dash-tabular ${
                (recipeCoverage?.percent ?? 0) >= 70
                  ? "text-[var(--dash-success-text)]"
                  : (recipeCoverage?.percent ?? 0) >= 30
                    ? "text-[var(--dash-gold-text)]"
                    : "text-[var(--dash-text-muted)]"
              }`}
            >
              {recipeCoverage ? `${recipeCoverage.percent}%` : "0%"}
            </p>
          </div>
        </div>

        {/* Horario y promos */}
        {(menu.availableHours?.start || promoCount > 0) && (
          <div className="flex items-center gap-3 text-[11px] text-[var(--dash-text-muted)]">
            {menu.availableHours?.start && menu.availableHours?.end && (
              <span className="inline-flex items-center gap-1 dash-tabular">
                <Clock size={11} />
                {menu.availableHours.start} - {menu.availableHours.end}
              </span>
            )}
            {promoCount > 0 && (
              <span className="inline-flex items-center gap-1 text-[var(--dash-gold-text)] font-medium dash-tabular">
                <Tag size={11} />
                {promoCount} promo{promoCount === 1 ? "" : "s"}
              </span>
            )}
          </div>
        )}

        {/* Footer */}
        <div
          className="pt-2.5 border-t border-[var(--dash-border)] flex items-center justify-between gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          {confirmDelete ? (
            <>
              <span className="text-[11px] font-medium text-[var(--dash-danger-text)]">
                ¿Eliminar carta?
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] border border-[var(--dash-border)] text-[var(--dash-text-secondary)]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (menu._id) onDelete(menu._id);
                    setConfirmDelete(false);
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[var(--dash-danger)] text-white"
                >
                  Confirmar
                </button>
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onOpenArchitect(menu)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-xl text-xs font-semibold border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] hover:opacity-90"
              >
                <Workflow size={13} />
                Abrir arquitecto
              </button>
              <button
                type="button"
                onClick={handleCopyLink}
                aria-label="Copiar enlace público"
                className="inline-flex items-center justify-center h-8 w-8 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
              >
                {copied ? (
                  <Check size={13} className="text-[var(--dash-success-text)]" />
                ) : (
                  <Copy size={13} />
                )}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label={`Eliminar ${menu.name}`}
                className="inline-flex items-center justify-center h-8 w-8 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-danger-text)] hover:border-[var(--dash-danger-border)]"
              >
                <Trash2 size={13} />
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

export default memo(MenuCard);
