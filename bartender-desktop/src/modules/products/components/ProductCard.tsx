import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  Pencil,
  Star,
  Trash2,
  UtensilsCrossed,
  Wine,
} from "lucide-react";
import type { Product } from "../../../types/product";
import {
  computeProductMargin,
  formatNaturalTitle,
  formatProductPrice,
  getEffectivePrice,
  getMarginToneClass,
  getPromoBadgeLabel,
  getRecipeIntegrityStatus,
} from "../utils/productFormatters";

interface ProductCardProps {
  product: Product;
  toggling?: boolean;
  onView: (product: Product) => void;
  onEdit: (product: Product) => void;
  onDelete: (id: string) => Promise<void>;
  onToggleAvailability?: (product: Product) => Promise<void>;
}

export default function ProductCard({
  product,
  toggling = false,
  onView,
  onEdit,
  onDelete,
  onToggleAvailability,
}: ProductCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const effectivePrice = getEffectivePrice(product);
  const hasDiffPrice = Math.abs(effectivePrice - product.price) > 0.5;
  const promoBadge = getPromoBadgeLabel(product);
  const margin = computeProductMargin(effectivePrice, product.cost);
  const recipe = getRecipeIntegrityStatus(product);

  const handleConfirmDelete = async () => {
    if (!product._id) return;
    setDeleting(true);
    try {
      await onDelete(product._id);
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <article
      onClick={() => onView(product)}
      className={`dash-panel group flex flex-col justify-between overflow-hidden transition-colors cursor-pointer hover:border-[var(--dash-gold-border)] ${
        !product.available ? "opacity-70" : ""
      }`}
    >
      {/* Solo mostrar caja de imagen 16:9 cuando existe foto real */}
      {product.image ? (
        <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]">
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
            {promoBadge && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold border border-[var(--dash-gold-border)] bg-[var(--dash-surface)]/95 text-[var(--dash-gold-text)] dash-tabular">
                {promoBadge}
              </span>
            )}
            {product.featured && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border border-[var(--dash-gold-border)] bg-[var(--dash-gold)] text-[#09090b]">
                <Star size={10} className="fill-current" />
                Destacado
              </span>
            )}
          </div>
        </div>
      ) : null}

      <div className="p-4 flex flex-col flex-1 gap-3">
        {/* Cabecera compacta */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            {!product.image && (
              <div
                className={`h-9 w-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${
                  product.type === "drink"
                    ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                    : "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                }`}
              >
                {product.type === "drink" ? (
                  <Wine size={16} />
                ) : (
                  <UtensilsCrossed size={16} />
                )}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-medium text-[var(--dash-text-muted)]">
                  {formatNaturalTitle(product.category) || "Sin categoría"}
                </span>
                {!product.image && promoBadge && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] dash-tabular">
                    {promoBadge}
                  </span>
                )}
                {!product.image && product.featured && (
                  <Star
                    size={12}
                    className="text-[var(--dash-gold-text)] fill-current shrink-0"
                    aria-label="Destacado"
                  />
                )}
              </div>
              <h3 className="text-sm font-semibold text-[var(--dash-text)] leading-snug mt-0.5 line-clamp-1">
                {formatNaturalTitle(product.name)}
              </h3>
            </div>
          </div>

          {onToggleAvailability && (
            <button
              type="button"
              role="switch"
              aria-checked={product.available}
              aria-label={
                product.available
                  ? `Pausar ${product.name}`
                  : `Habilitar ${product.name}`
              }
              disabled={toggling}
              onClick={(e) => {
                e.stopPropagation();
                onToggleAvailability(product);
              }}
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
                product.available
                  ? "border-[var(--dash-success-border)] bg-[var(--dash-success)]"
                  : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]"
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                  product.available ? "translate-x-[18px]" : "translate-x-[2px]"
                }`}
              />
            </button>
          )}
        </div>

        {product.description && (
          <p className="text-xs text-[var(--dash-text-muted)] line-clamp-2 leading-relaxed">
            {product.description}
          </p>
        )}

        {/* Métricas operativas */}
        <div className="grid grid-cols-3 gap-2 pt-2 mt-auto border-t border-[var(--dash-border)]">
          <div>
            <p className="text-[10px] text-[var(--dash-text-muted)]">Precio</p>
            <p className="text-sm font-bold text-[var(--dash-text)] dash-tabular">
              {formatProductPrice(effectivePrice)}
            </p>
            {hasDiffPrice && (
              <p className="text-[10px] text-[var(--dash-text-muted)] line-through dash-tabular">
                {formatProductPrice(product.price)}
              </p>
            )}
          </div>

          <div>
            <p className="text-[10px] text-[var(--dash-text-muted)]">Margen</p>
            <p className={`text-sm font-bold dash-tabular ${getMarginToneClass(margin)}`}>
              {margin !== null ? `${margin}%` : "Sin costo"}
            </p>
          </div>

          <div>
            <p className="text-[10px] text-[var(--dash-text-muted)]">Receta</p>
            <p
              className={`inline-flex items-center gap-1 text-[11px] font-medium mt-0.5 ${
                recipe.linked
                  ? "text-[var(--dash-success-text)]"
                  : "text-[var(--dash-text-muted)]"
              }`}
            >
              {recipe.linked ? (
                <CheckCircle2 size={11} className="shrink-0" />
              ) : (
                <AlertCircle size={11} className="shrink-0" />
              )}
              <span className="truncate">{recipe.label}</span>
            </p>
          </div>
        </div>

        {/* Footer acciones */}
        <div
          className="pt-2 border-t border-[var(--dash-border)] flex items-center justify-between gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--dash-text-muted)] dash-tabular">
            {toggling ? (
              <Loader2 size={11} className="animate-spin" />
            ) : (
              <Clock size={11} />
            )}
            {product.preparationTime || 0} min
          </span>

          {confirmDelete ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-2 py-1 rounded-lg text-[11px] border border-[var(--dash-border)] text-[var(--dash-text-secondary)]"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-[var(--dash-danger)] text-white"
              >
                {deleting ? "..." : "Eliminar"}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onView(product)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
              >
                <Eye size={12} />
                Ver
              </button>
              <button
                type="button"
                onClick={() => onEdit(product)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] hover:opacity-90"
              >
                <Pencil size={12} />
                Editar
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label={`Eliminar ${product.name}`}
                className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-danger-text)] hover:border-[var(--dash-danger-border)]"
              >
                <Trash2 size={12} />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
