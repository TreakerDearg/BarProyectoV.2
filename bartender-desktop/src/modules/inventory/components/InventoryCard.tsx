import { useState } from "react";
import {
  BookOpen,
  Eye,
  Pencil,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import type { InventoryItem } from "../types/inventory";
import {
  STOCK_STATUS_META,
  formatCategoryLabel,
  formatCurrency,
  formatInventoryQty,
  getRecipeUsages,
  getSectorLabel,
  getStockLevelPercent,
  getStockStatus,
} from "../utils/inventoryHelpers";

interface InventoryCardProps {
  item: InventoryItem;
  onView: (item: InventoryItem) => void;
  onEdit: (item: InventoryItem) => void;
  onAdjust: (item: InventoryItem) => void;
  onDelete: (id: string) => Promise<void>;
}

export default function InventoryCard({
  item,
  onView,
  onEdit,
  onAdjust,
  onDelete,
}: InventoryCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const status = getStockStatus(item);
  const meta = STOCK_STATUS_META[status];
  const pct = getStockLevelPercent(item);
  const usages = getRecipeUsages(item);
  const value = Math.max(0, Number(item.stock ?? 0)) * Math.max(0, Number(item.cost ?? 0));

  const handleConfirmDelete = async () => {
    if (!item._id) return;
    setDeleting(true);
    try {
      await onDelete(item._id);
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <article
      onClick={() => onView(item)}
      className="dash-panel flex flex-col justify-between overflow-hidden cursor-pointer transition-colors hover:border-[var(--dash-gold-border)]"
    >
      {item.image ? (
        <div className="aspect-[16/9] w-full overflow-hidden border-b border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]">
          <img
            src={item.image}
            alt={item.name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </div>
      ) : null}

      <div className="p-4 flex flex-col flex-1 gap-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] text-[var(--dash-text-muted)]">
              {formatCategoryLabel(item.category)} · {getSectorLabel(item.sector)}
            </p>
            <h3 className="text-sm font-semibold text-[var(--dash-text)] mt-0.5 truncate">
              {item.name}
            </h3>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${meta.badgeCls}`}
          >
            {meta.label}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-lg font-bold text-[var(--dash-text)] dash-tabular">
              {formatInventoryQty(item.stock, item.unit)}
            </span>
            <span className="text-[11px] font-semibold text-[var(--dash-gold-text)] dash-tabular">
              {formatCurrency(value)}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--dash-surface-subtle)] overflow-hidden">
            <div
              className={`h-full rounded-full ${meta.barCls}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] text-[var(--dash-text-muted)] dash-tabular">
            <span>mín {formatInventoryQty(item.minStock, item.unit)}</span>
            {usages.length > 0 && (
              <span className="inline-flex items-center gap-1 text-[var(--dash-accent-text)]">
                <BookOpen size={10} />
                {usages.length} receta{usages.length === 1 ? "" : "s"}
              </span>
            )}
          </div>
        </div>

        <div
          className="pt-2.5 mt-auto border-t border-[var(--dash-border)] flex items-center justify-between gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          {confirmDelete ? (
            <div className="flex items-center gap-1.5 w-full justify-end">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-2 py-1 rounded-lg text-[11px] border border-[var(--dash-border)] text-[var(--dash-text-secondary)]"
              >
                No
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
            <>
              <button
                type="button"
                onClick={() => onAdjust(item)}
                className="flex-1 inline-flex items-center justify-center gap-1 h-8 px-2.5 rounded-lg text-[11px] font-semibold border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
              >
                <SlidersHorizontal size={12} />
                Ajustar
              </button>
              <button
                type="button"
                onClick={() => onView(item)}
                aria-label={`Ver ${item.name}`}
                className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]"
              >
                <Eye size={13} />
              </button>
              <button
                type="button"
                onClick={() => onEdit(item)}
                aria-label={`Editar ${item.name}`}
                className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]"
              >
                <Pencil size={13} />
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label={`Eliminar ${item.name}`}
                className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-danger-text)]"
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
