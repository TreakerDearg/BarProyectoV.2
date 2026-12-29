import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  Loader2,
  ShoppingCart,
} from "lucide-react";
import type { InventoryItem } from "../../types/inventory";
import type { BulkRestockEntry } from "../../services/inventoryService";
import {
  STOCK_STATUS_META,
  formatCurrency,
  formatInventoryQty,
  getRecipeUsages,
  getStockStatus,
  getSuggestedRestockQty,
} from "../../utils/inventoryHelpers";

interface InventoryRestockPanelProps {
  items: InventoryItem[];
  onBulkRestock: (entries: BulkRestockEntry[]) => Promise<void>;
}

export default function InventoryRestockPanel({
  items,
  onBulkRestock,
}: InventoryRestockPanelProps) {
  const candidates = useMemo(
    () =>
      items
        .filter((i) => getStockStatus(i) !== "optimal")
        .sort((a, b) => {
          const impDiff = getRecipeUsages(b).length - getRecipeUsages(a).length;
          if (impDiff !== 0) return impDiff;
          return Number(a.stock ?? 0) - Number(b.stock ?? 0);
        }),
    [items]
  );

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [customQtys, setCustomQtys] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);

  const getQty = (item: InventoryItem) => {
    const id = item._id || "";
    return customQtys[id] ?? getSuggestedRestockQty(item);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selectedIds.size === candidates.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(candidates.map((c) => c._id || "").filter(Boolean)));
    }
  };

  const selectedItems = candidates.filter((c) =>
    selectedIds.has(c._id || "")
  );
  const selectedTotalCost = selectedItems.reduce(
    (sum, item) => sum + getQty(item) * Math.max(0, Number(item.cost ?? 0)),
    0
  );

  const handleConfirm = async () => {
    const entries: BulkRestockEntry[] = selectedItems
      .map((item) => ({
        id: item._id || "",
        quantity: getQty(item),
        reason: "Reposición masiva",
      }))
      .filter((e) => e.id && e.quantity > 0);
    if (entries.length === 0) return;

    setSubmitting(true);
    try {
      await onBulkRestock(entries);
      setSelectedIds(new Set());
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportOrder = () => {
    const rowsSource = selectedItems.length > 0 ? selectedItems : candidates;
    const headers = [
      "Insumo",
      "Proveedor",
      "Stock actual",
      "Cantidad a pedir",
      "Unidad",
      "Costo estimado",
    ];
    const rows = rowsSource.map((item) => {
      const qty = getQty(item);
      const est = qty * Math.max(0, Number(item.cost ?? 0));
      return [
        `"${item.name.replace(/"/g, '""')}"`,
        `"${(item.supplier || "Sin proveedor").replace(/"/g, '""')}"`,
        item.stock,
        qty,
        item.unit,
        Math.round(est),
      ].join(",");
    });
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "lista-compra-inventario.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  if (candidates.length === 0) {
    return (
      <div className="dash-panel py-14 text-center space-y-2">
        <CheckCircle2
          size={26}
          className="mx-auto text-[var(--dash-success-text)]"
        />
        <p className="text-sm font-medium text-[var(--dash-text)]">
          Todo el inventario está en nivel óptimo
        </p>
        <p className="text-xs text-[var(--dash-text-muted)]">
          No hay insumos agotados, críticos ni bajos pendientes de reposición.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Barra de acción */}
      <div className="dash-panel p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-[var(--dash-text)]">
            Lista de reposición sugerida ({candidates.length})
          </h2>
          <p className="text-xs text-[var(--dash-text-muted)] dash-tabular mt-0.5">
            {selectedItems.length > 0
              ? `${selectedItems.length} seleccionados · costo estimado ${formatCurrency(selectedTotalCost)}`
              : "Selecciona los insumos recibidos para ingresar stock en un paso."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportOrder}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
          >
            <Download size={13} />
            Exportar pedido CSV
          </button>

          <button
            type="button"
            disabled={selectedItems.length === 0 || submitting}
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <ShoppingCart size={14} />
            )}
            Confirmar ingreso ({selectedItems.length})
          </button>
        </div>
      </div>

      {/* Tabla de reposición */}
      <div className="dash-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[11px] font-semibold text-[var(--dash-text-muted)]">
                <th className="py-2.5 px-4 w-10">
                  <input
                    type="checkbox"
                    checked={
                      candidates.length > 0 &&
                      selectedIds.size === candidates.length
                    }
                    onChange={toggleAll}
                    aria-label="Seleccionar todos"
                  />
                </th>
                <th className="py-2.5 px-3">Insumo</th>
                <th className="py-2.5 px-3">Proveedor</th>
                <th className="py-2.5 px-3">Stock actual</th>
                <th className="py-2.5 px-3">Cantidad a ingresar</th>
                <th className="py-2.5 px-4 text-right">Costo est.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--dash-border)] text-xs">
              {candidates.map((item) => {
                const id = item._id || "";
                const status = getStockStatus(item);
                const meta = STOCK_STATUS_META[status];
                const qty = getQty(item);
                const estCost = qty * Math.max(0, Number(item.cost ?? 0));
                const usages = getRecipeUsages(item);

                return (
                  <tr key={id} className="hover:bg-[var(--dash-surface-subtle)]">
                    <td className="py-2.5 px-4">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(id)}
                        onChange={() => toggleSelect(id)}
                        aria-label={`Seleccionar ${item.name}`}
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-[var(--dash-text)]">
                          {item.name}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-medium border ${meta.badgeCls}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      {usages.length > 0 && (
                        <p className="text-[11px] text-[var(--dash-accent-text)] mt-0.5">
                          Impacta {usages.length} receta{usages.length === 1 ? "" : "s"}
                        </p>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-[var(--dash-text-secondary)]">
                      {item.supplier || "Sin proveedor"}
                    </td>
                    <td className="py-2.5 px-3 dash-tabular">
                      <span className="font-semibold text-[var(--dash-text)]">
                        {formatInventoryQty(item.stock, item.unit)}
                      </span>
                      <span className="block text-[10px] text-[var(--dash-text-muted)]">
                        mín {formatInventoryQty(item.minStock, item.unit)}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="inline-flex items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={qty}
                          onChange={(e) =>
                            setCustomQtys((prev) => ({
                              ...prev,
                              [id]: Math.max(0, Number(e.target.value)),
                            }))
                          }
                          className="w-24 h-8 px-2.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs font-semibold text-[var(--dash-text)] dash-tabular focus:outline-none focus:border-[var(--dash-gold-border)]"
                        />
                        <span className="text-[11px] text-[var(--dash-text-muted)]">
                          {item.unit}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-right font-semibold text-[var(--dash-text)] dash-tabular">
                      {formatCurrency(estCost)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
