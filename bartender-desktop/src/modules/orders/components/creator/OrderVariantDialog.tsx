import { Utensils, Wine, X } from "lucide-react";
import type { Recipe } from "../../../recipes/types/recipe";
import type { Product } from "../../../../types/product";
import { formatNaturalTitle } from "../../utils/orderFormatters";

interface OrderVariantDialogProps {
  product: Product;
  variants: Recipe[];
  onSelect: (variant: Recipe | null) => void;
  onClose: () => void;
}

export default function OrderVariantDialog({
  product,
  variants,
  onSelect,
  onClose,
}: OrderVariantDialogProps) {
  const isDrink = product.type === "drink";

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Elegir variante de ${product.name}`}
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface)] p-5 shadow-2xl">
        <div className="flex items-start justify-between border-b border-[var(--dash-border)] pb-3.5">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                isDrink
                  ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                  : "border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)]"
              }`}
            >
              {isDrink ? <Wine className="h-5 w-5" /> : <Utensils className="h-5 w-5" />}
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--dash-text)]">
                {formatNaturalTitle(product.name)}
              </h3>
              <p className="text-xs text-[var(--dash-text-muted)]">
                Elige la presentación para agregar al ticket
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar selector de variante"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--dash-border)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="my-4 max-h-[55vh] space-y-2 overflow-y-auto dash-scrollbar">
          <button
            type="button"
            onClick={() => onSelect(null)}
            className="flex w-full items-center justify-between rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3.5 text-left hover:border-[var(--dash-gold-border)] transition-colors"
          >
            <div>
              <p className="text-sm font-semibold text-[var(--dash-text)]">
                Presentación clásica
              </p>
              <p className="text-xs text-[var(--dash-text-muted)]">
                Receta principal
              </p>
            </div>
            <span className="text-sm font-bold text-[var(--dash-gold-text)] dash-tabular">
              ${product.price.toLocaleString("es-AR")}
            </span>
          </button>

          {variants.map((v) => {
            const varPrice = v.newPrice && v.newPrice > 0 ? v.newPrice : product.price;
            const varLabel =
              v.variantName ||
              v.name ||
              (typeof v.product === "object" ? v.product?.name : "") ||
              "Variante";

            return (
              <button
                key={v._id}
                type="button"
                onClick={() => onSelect(v)}
                className="flex w-full items-center justify-between rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3.5 text-left hover:border-[var(--dash-accent-border)] transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-[var(--dash-text)]">
                      {formatNaturalTitle(varLabel)}
                    </p>
                    <span className="rounded border border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--dash-accent-text)]">
                      Variante
                    </span>
                  </div>
                  <p className="text-xs text-[var(--dash-text-muted)]">
                    {v.type === "food" ? "Receta de cocina" : "Receta de barra"}
                  </p>
                </div>
                <span className="text-sm font-bold text-[var(--dash-accent-text)] dash-tabular">
                  ${varPrice.toLocaleString("es-AR")}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex justify-end border-t border-[var(--dash-border)] pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-4 py-2 text-xs font-semibold text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
