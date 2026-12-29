import { useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Eye,
  Pencil,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import type { InventoryItem } from "../../types/inventory";
import {
  STOCK_STATUS_META,
  formatCategoryLabel,
  formatCurrency,
  formatInventoryQty,
  getRecipeUsages,
  getSectorLabel,
  getStockLevelPercent,
  getStockStatus,
} from "../../utils/inventoryHelpers";

interface InventoryTableViewProps {
  items: InventoryItem[];
  onView: (item: InventoryItem) => void;
  onEdit: (item: InventoryItem) => void;
  onAdjust: (item: InventoryItem) => void;
  onDelete: (id: string) => Promise<void>;
}

export default function InventoryTableView({
  items,
  onView,
  onEdit,
  onAdjust,
  onDelete,
}: InventoryTableViewProps) {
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
              <th className="py-2.5 px-4">Insumo</th>
              <th className="py-2.5 px-3">Sector</th>
              <th className="py-2.5 px-3">Stock / Mínimo</th>
              <th className="py-2.5 px-3 text-right">Valor</th>
              <th className="py-2.5 px-3">Estado</th>
              <th className="py-2.5 px-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--dash-border)] text-xs">
            {items.map((item) => {
              const id = item._id || "";
              const status = getStockStatus(item);
              const meta = STOCK_STATUS_META[status];
              const pct = getStockLevelPercent(item);
              const usages = getRecipeUsages(item);
              const value = Math.max(0, Number(item.stock ?? 0)) * Math.max(0, Number(item.cost ?? 0));
              const confirmingDelete = confirmDeleteId === id;

              return (
                <tr
                  key={id}
                  onClick={() => onView(item)}
                  className="hover:bg-[var(--dash-surface-subtle)] transition-colors cursor-pointer"
                >
                  {/* Insumo */}
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-3 min-w-[210px]">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="h-9 w-9 rounded-lg object-cover border border-[var(--dash-border)] shrink-0"
                        />
                      ) : null}
                      <div className="min-w-0">
                        <p className="font-semibold text-[var(--dash-text)] truncate">
                          {item.name}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[var(--dash-text-muted)]">
                          <span>{formatCategoryLabel(item.category)}</span>
                          {usages.length > 0 && (
                            <span className="inline-flex items-center gap-1 text-[var(--dash-accent-text)]">
                              <BookOpen size={10} />
                              {usages.length} receta{usages.length === 1 ? "" : "s"}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Sector */}
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className="px-2 py-0.5 rounded-full text-[11px] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]">
                      {getSectorLabel(item.sector)}
                    </span>
                  </td>

                  {/* Stock + barra de nivel */}
                  <td className="py-2.5 px-3 min-w-[170px]">
                    <div className="flex items-baseline justify-between gap-2 mb-1">
                      <span className="font-bold text-[var(--dash-text)] dash-tabular">
                        {formatInventoryQty(item.stock, item.unit)}
                      </span>
                      <span className="text-[10px] text-[var(--dash-text-muted)] dash-tabular">
                        mín {formatInventoryQty(item.minStock, item.unit)}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--dash-surface-subtle)] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${meta.barCls}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </td>

                  {/* Valor */}
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <span className="font-semibold text-[var(--dash-text)] dash-tabular">
                      {formatCurrency(value)}
                    </span>
                  </td>

                  {/* Estado */}
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${meta.badgeCls}`}
                    >
                      {(status === "empty" || status === "critical") && (
                        <AlertCircle size={10} />
                      )}
                      {meta.label}
                    </span>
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
                          onClick={() => onAdjust(item)}
                          className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg text-[11px] font-semibold border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] hover:opacity-90"
                        >
                          <SlidersHorizontal size={11} />
                          Ajustar
                        </button>
                        <button
                          type="button"
                          onClick={() => onView(item)}
                          aria-label={`Ver ${item.name}`}
                          className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
                        >
                          <Eye size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(item)}
                          aria-label={`Editar ${item.name}`}
                          className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(id)}
                          aria-label={`Eliminar ${item.name}`}
                          className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-danger-text)] hover:border-[var(--dash-danger-border)]"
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
