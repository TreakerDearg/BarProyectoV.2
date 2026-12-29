import { useEffect, useState } from "react";
import {
  Clock,
  Pencil,
  Star,
  Tag,
  Trash2,
  UtensilsCrossed,
  Wine,
  X,
} from "lucide-react";
import type { Product } from "../../../types/product";
import {
  computeProductMargin,
  formatNaturalTitle,
  formatProductPrice,
  getDietaryLabel,
  getEffectivePrice,
  getMarginToneClass,
  getPromoBadgeLabel,
} from "../utils/productFormatters";
import ProductCostCalculator from "./drawer/ProductCostCalculator";

type DrawerTab = "summary" | "costs" | "variants";

interface ProductDetailDrawerProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (product: Product) => void;
  onDelete: (id: string) => Promise<void>;
}

export default function ProductDetailDrawer({
  product,
  isOpen,
  onClose,
  onEdit,
  onDelete,
}: ProductDetailDrawerProps) {
  const [tab, setTab] = useState<DrawerTab>("summary");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !product) return null;

  const effectivePrice = getEffectivePrice(product);
  const hasDiffPrice = Math.abs(effectivePrice - product.price) > 0.5;
  const promoBadge = getPromoBadgeLabel(product);
  const margin = computeProductMargin(effectivePrice, product.cost);

  const handleConfirmDelete = async () => {
    if (!product._id) return;
    setDeleting(true);
    try {
      await onDelete(product._id);
      setConfirmDelete(false);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Cerrar detalle"
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-[1px]"
      />

      {/* Drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--dash-border)] bg-[var(--dash-surface)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 p-4 border-b border-[var(--dash-border)]">
          <div className="flex items-start gap-3 min-w-0">
            {product.image ? (
              <img
                src={product.image}
                alt={product.name}
                className="h-12 w-12 rounded-xl object-cover border border-[var(--dash-border)] shrink-0"
              />
            ) : (
              <div
                className={`h-12 w-12 rounded-xl border flex items-center justify-center shrink-0 ${
                  product.type === "drink"
                    ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                    : "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                }`}
              >
                {product.type === "drink" ? (
                  <Wine size={20} />
                ) : (
                  <UtensilsCrossed size={20} />
                )}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-medium text-[var(--dash-text-muted)]">
                  {formatNaturalTitle(product.category) || "Sin categoría"}
                </span>
                {product.featured && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]">
                    <Star size={9} className="fill-current" />
                    Destacado
                  </span>
                )}
              </div>
              <h2 className="text-base font-semibold text-[var(--dash-text)] leading-snug truncate">
                {formatNaturalTitle(product.name)}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
          >
            <X size={16} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 px-4 pt-3 border-b border-[var(--dash-border)]">
          {(
            [
              { id: "summary", label: "Resumen" },
              { id: "costs", label: "Costos y margen" },
              { id: "variants", label: "Variantes" },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
                  active
                    ? "border-[var(--dash-gold)] text-[var(--dash-gold-text)]"
                    : "border-transparent text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {tab === "summary" && (
            <>
              {/* Hero de precios */}
              <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] text-[var(--dash-text-muted)]">
                    Precio vigente en carta
                  </p>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <span className="text-2xl font-bold text-[var(--dash-text)] dash-tabular">
                      {formatProductPrice(effectivePrice)}
                    </span>
                    {hasDiffPrice && (
                      <span className="text-xs text-[var(--dash-text-muted)] line-through dash-tabular">
                        {formatProductPrice(product.price)}
                      </span>
                    )}
                  </div>
                  {product.activePromotion && (
                    <p className="text-[11px] font-medium text-[var(--dash-gold-text)] mt-1">
                      Promo activa: {product.activePromotion.name} ({promoBadge})
                    </p>
                  )}
                </div>

                <div className="text-right">
                  <p className="text-[11px] text-[var(--dash-text-muted)]">
                    Margen
                  </p>
                  <p
                    className={`text-xl font-bold dash-tabular mt-0.5 ${getMarginToneClass(
                      margin
                    )}`}
                  >
                    {margin !== null ? `${margin}%` : "N/A"}
                  </p>
                </div>
              </div>

              {/* Estado y tiempo */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3">
                  <p className="text-[11px] text-[var(--dash-text-muted)]">Estado</p>
                  <p
                    className={`text-xs font-semibold mt-1 ${
                      product.available
                        ? "text-[var(--dash-success-text)]"
                        : "text-[var(--dash-danger-text)]"
                    }`}
                  >
                    {product.available ? "Disponible en carta" : "Pausado"}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3">
                  <p className="text-[11px] text-[var(--dash-text-muted)]">
                    Tiempo de preparación
                  </p>
                  <p className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--dash-text)] mt-1 dash-tabular">
                    <Clock size={12} className="text-[var(--dash-text-muted)]" />
                    {product.preparationTime || 0} min
                  </p>
                </div>
              </div>

              {/* Descripción */}
              {product.description && (
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold text-[var(--dash-text)]">
                    Descripción comercial
                  </h3>
                  <p className="text-xs text-[var(--dash-text-secondary)] leading-relaxed">
                    {product.description}
                  </p>
                </div>
              )}

              {/* Restricciones dietéticas */}
              {(product.dietaryRestrictions?.length ?? 0) > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-[var(--dash-text)]">
                    Restricciones dietéticas
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {product.dietaryRestrictions.map((code) => (
                      <span
                        key={code}
                        className="px-2 py-0.5 rounded-full text-[11px] font-medium border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                      >
                        {getDietaryLabel(code)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Tags */}
              {(product.tags?.length ?? 0) > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-[var(--dash-text)]">
                    Etiquetas
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {product.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]"
                      >
                        <Tag size={10} />
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {tab === "costs" && <ProductCostCalculator product={product} />}

          {tab === "variants" && (
            <div className="space-y-3 text-xs">
              <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-4 space-y-2">
                <p className="font-semibold text-[var(--dash-text)]">
                  Clasificación en carta
                </p>
                <dl className="grid grid-cols-2 gap-y-2 gap-x-3 pt-1">
                  <dt className="text-[var(--dash-text-muted)]">Tipo</dt>
                  <dd className="text-[var(--dash-text)] font-medium">
                    {product.type === "drink" ? "Bebida / Mixología" : "Comida / Plato"}
                  </dd>
                  {product.type === "drink" && (
                    <>
                      <dt className="text-[var(--dash-text-muted)]">Estilo</dt>
                      <dd className="text-[var(--dash-text)] font-medium">
                        {product.drinkStyle === "author" ? "De autor" : "Clásico"}
                      </dd>
                    </>
                  )}
                  <dt className="text-[var(--dash-text-muted)]">Subcategoría</dt>
                  <dd className="text-[var(--dash-text)] font-medium">
                    {formatNaturalTitle(product.subcategory) || "No definida"}
                  </dd>
                </dl>
              </div>

              <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-4 space-y-1.5">
                <p className="font-semibold text-[var(--dash-text)]">
                  Menús asignados
                </p>
                <p className="text-[var(--dash-text-muted)]">
                  {(product.menuIds?.length ?? 0) > 0
                    ? `Presente en ${product.menuIds!.length} menú${
                        product.menuIds!.length === 1 ? "" : "s"
                      }.`
                    : "Disponible en la carta general sin restricción de menú."}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer sticky */}
        <div className="p-4 border-t border-[var(--dash-border)] bg-[var(--dash-surface)] flex items-center justify-between gap-2">
          {confirmDelete ? (
            <>
              <span className="text-xs font-medium text-[var(--dash-danger-text)]">
                ¿Eliminar este producto?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-2 rounded-xl text-xs font-medium border border-[var(--dash-border)] text-[var(--dash-text-secondary)]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--dash-danger)] text-white"
                >
                  {deleting ? "Eliminando..." : "Confirmar"}
                </button>
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-danger-text)] hover:border-[var(--dash-danger-border)]"
              >
                <Trash2 size={14} />
                Eliminar
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(product);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90"
              >
                <Pencil size={14} />
                Editar producto
              </button>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
