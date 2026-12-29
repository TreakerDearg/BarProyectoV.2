import { useState } from "react";
import {
  CheckCircle2,
  Eye,
  Loader2,
  Pencil,
  Trash2,
  UtensilsCrossed,
  Wine,
  AlertCircle,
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
} from "../../utils/productFormatters";

interface ProductsTableViewProps {
  products: Product[];
  togglingId: string | null;
  onView: (product: Product) => void;
  onEdit: (product: Product) => void;
  onDelete: (id: string) => Promise<void>;
  onToggleAvailability: (product: Product) => Promise<void>;
}

export default function ProductsTableView({
  products,
  togglingId,
  onView,
  onEdit,
  onDelete,
  onToggleAvailability,
}: ProductsTableViewProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDelete(id);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="dash-panel overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[11px] font-semibold text-[var(--dash-text-muted)]">
              <th className="py-2.5 px-4">Producto</th>
              <th className="py-2.5 px-3">Categoría</th>
              <th className="py-2.5 px-3 text-right">Precio</th>
              <th className="py-2.5 px-3">Receta</th>
              <th className="py-2.5 px-3 text-right">Margen</th>
              <th className="py-2.5 px-3">Estado</th>
              <th className="py-2.5 px-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--dash-border)] text-xs">
            {products.map((product) => {
              const id = product._id || "";
              const effectivePrice = getEffectivePrice(product);
              const hasDiffPrice =
                Math.abs(effectivePrice - product.price) > 0.5;
              const promoBadge = getPromoBadgeLabel(product);
              const margin = computeProductMargin(effectivePrice, product.cost);
              const recipe = getRecipeIntegrityStatus(product);
              const isToggling = togglingId === id;
              const confirmingDelete = confirmDeleteId === id;

              return (
                <tr
                  key={id}
                  onClick={() => onView(product)}
                  className="hover:bg-[var(--dash-surface-subtle)] transition-colors cursor-pointer"
                >
                  {/* Producto */}
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-3 min-w-[200px]">
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          className="h-10 w-10 rounded-lg object-cover border border-[var(--dash-border)] shrink-0"
                        />
                      ) : (
                        <div
                          className={`h-10 w-10 rounded-lg border flex items-center justify-center shrink-0 ${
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
                        <p className="font-semibold text-[var(--dash-text)] truncate">
                          {formatNaturalTitle(product.name)}
                        </p>
                        {product.description && (
                          <p className="text-[11px] text-[var(--dash-text-muted)] truncate max-w-[260px]">
                            {product.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Categoría */}
                  <td className="py-2.5 px-3">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] whitespace-nowrap">
                      {formatNaturalTitle(product.category) || "Sin categoría"}
                    </span>
                  </td>

                  {/* Precio */}
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <div className="flex flex-col items-end">
                      <div className="flex items-center gap-1.5">
                        {promoBadge && (
                          <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] dash-tabular">
                            {promoBadge}
                          </span>
                        )}
                        <span className="font-semibold text-[var(--dash-text)] dash-tabular">
                          {formatProductPrice(effectivePrice)}
                        </span>
                      </div>
                      {hasDiffPrice && (
                        <span className="text-[10px] text-[var(--dash-text-muted)] line-through dash-tabular">
                          {formatProductPrice(product.price)}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Receta */}
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                        recipe.linked
                          ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                          : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
                      }`}
                    >
                      {recipe.linked ? (
                        <CheckCircle2 size={11} />
                      ) : (
                        <AlertCircle size={11} />
                      )}
                      {recipe.label}
                    </span>
                  </td>

                  {/* Margen */}
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <span className={`font-semibold dash-tabular ${getMarginToneClass(margin)}`}>
                      {margin !== null ? `${margin}%` : "Sin costo"}
                    </span>
                  </td>

                  {/* Estado toggle */}
                  <td
                    className="py-2.5 px-3 whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      role="switch"
                      aria-checked={product.available}
                      aria-label={
                        product.available
                          ? `Pausar ${product.name}`
                          : `Habilitar ${product.name}`
                      }
                      disabled={isToggling}
                      onClick={() => onToggleAvailability(product)}
                      className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--dash-text-secondary)] disabled:opacity-50"
                    >
                      <span
                        className={`relative inline-flex h-4.5 w-8 shrink-0 items-center rounded-full border transition-colors ${
                          product.available
                            ? "border-[var(--dash-success-border)] bg-[var(--dash-success)]"
                            : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]"
                        }`}
                      >
                        <span
                          className={`inline-block h-3 w-3 rounded-full bg-white shadow transition-transform ${
                            product.available ? "translate-x-[15px]" : "translate-x-[2px]"
                          }`}
                        />
                      </span>
                      {isToggling ? (
                        <Loader2 size={11} className="animate-spin" />
                      ) : (
                        <span>{product.available ? "Disponible" : "Pausado"}</span>
                      )}
                    </button>
                  </td>

                  {/* Acciones */}
                  <td
                    className="py-2.5 px-4 text-right whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {confirmingDelete ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 rounded-lg text-[11px] border border-[var(--dash-border)] text-[var(--dash-text-secondary)]"
                        >
                          No
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === id}
                          onClick={() => handleConfirmDelete(id)}
                          className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-[var(--dash-danger)] text-white"
                        >
                          {deletingId === id ? "..." : "Eliminar"}
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onView(product)}
                          aria-label={`Ver ${product.name}`}
                          className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
                        >
                          <Eye size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(product)}
                          aria-label={`Editar ${product.name}`}
                          className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-gold-text)] hover:border-[var(--dash-gold-border)]"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(id)}
                          aria-label={`Eliminar ${product.name}`}
                          className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-danger-text)] hover:border-[var(--dash-danger-border)]"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
