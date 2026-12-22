import { PackageCheck, PackageX } from "lucide-react";
import type { Recipe } from "../../../recipes/types/recipe";

interface OrderItemStockListProps {
  recipe: Recipe;
  quantityMultiplier: number;
}

interface PopulatedInventoryRef {
  _id?: string;
  name?: string;
  unit?: string;
  stock?: number;
  minStock?: number;
}

export default function OrderItemStockList({
  recipe,
  quantityMultiplier,
}: OrderItemStockListProps) {
  const ingredients = recipe.ingredients || [];
  if (ingredients.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold text-[var(--dash-text-secondary)]">
          Insumos e inventario actual
        </h3>
        <span className="text-[11px] text-[var(--dash-text-muted)] dash-tabular">
          Base {quantityMultiplier}x
        </span>
      </div>

      <div className="space-y-1.5">
        {ingredients.map((ing, idx) => {
          const inv =
            ing.inventoryItem && typeof ing.inventoryItem === "object"
              ? (ing.inventoryItem as PopulatedInventoryRef)
              : null;
          const name = inv?.name || "Insumo sin vincular";
          const requiredQty = Math.round((ing.quantity * quantityMultiplier) * 100) / 100;
          const stock = inv?.stock ?? null;
          const minStock = inv?.minStock ?? 5;
          const invUnit = inv?.unit || ing.unit;

          const isOut = stock !== null && stock <= 0;
          const isLow = stock !== null && stock > 0 && stock <= minStock;

          const statusBadge =
            stock === null
              ? {
                  label: "Sin control",
                  className:
                    "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-muted)]",
                }
              : isOut
                ? {
                    label: "Agotado",
                    className:
                      "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]",
                  }
                : isLow
                  ? {
                      label: `Bajo (${stock} ${invUnit})`,
                      className:
                        "border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)]",
                    }
                  : {
                      label: `Stock: ${stock} ${invUnit}`,
                      className:
                        "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]",
                    };

          return (
            <div
              key={inv?._id || `${name}-${idx}`}
              className="flex items-center justify-between gap-2 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-3 py-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                {isOut ? (
                  <PackageX className="h-3.5 w-3.5 shrink-0 text-[var(--dash-danger)]" />
                ) : (
                  <PackageCheck className="h-3.5 w-3.5 shrink-0 text-[var(--dash-text-muted)]" />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[var(--dash-text)] truncate">
                    {name}
                  </p>
                  <p className="text-[11px] text-[var(--dash-text-muted)] dash-tabular">
                    Dosis: {requiredQty} {ing.unit}
                  </p>
                </div>
              </div>

              <span
                className={`shrink-0 rounded border px-2 py-0.5 text-[11px] font-semibold dash-tabular ${statusBadge.className}`}
              >
                {statusBadge.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
