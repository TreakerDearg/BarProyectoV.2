import { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Loader2,
  Plus,
  Search,
  ShoppingCart,
  X,
} from "lucide-react";
import type { InventoryItem } from "../../types/inventory";
import type {
  BulkRestockEntry,
  BulkRestockResult,
} from "../../services/inventoryService";
import {
  STOCK_STATUS_META,
  formatCurrency,
  formatInventoryQty,
  getRecipeUsages,
  getStockStatus,
  getSuggestedRestockQty,
} from "../../utils/inventoryHelpers";
import InventoryPagination from "../shared/InventoryPagination";

const PAGE_SIZE = 10;

interface InventoryRestockPanelProps {
  items: InventoryItem[];
  onBulkRestock: (entries: BulkRestockEntry[]) => Promise<BulkRestockResult>;
}

export default function InventoryRestockPanel({
  items,
  onBulkRestock,
}: InventoryRestockPanelProps) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [customQtys, setCustomQtys] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [rowBusyId, setRowBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const candidates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((i) => getStockStatus(i) !== "optimal")
      .filter((i) => {
        if (!q) return true;
        return (
          i.name.toLowerCase().includes(q) ||
          (i.supplier || "").toLowerCase().includes(q) ||
          (i.category || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const impDiff = getRecipeUsages(b).length - getRecipeUsages(a).length;
        if (impDiff !== 0) return impDiff;
        return Number(a.stock ?? 0) - Number(b.stock ?? 0);
      });
  }, [items, search]);

  const totalPages = Math.max(1, Math.ceil(candidates.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(page, 1), totalPages);
  const paginatedCandidates = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return candidates.slice(start, start + PAGE_SIZE);
  }, [candidates, safePage]);

  const getQtyString = (item: InventoryItem) => {
    const id = item._id || "";
    if (Object.prototype.hasOwnProperty.call(customQtys, id)) {
      return customQtys[id];
    }
    return String(getSuggestedRestockQty(item));
  };

  const getQtyNumber = (item: InventoryItem) => {
    const raw = getQtyString(item);
    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? num : 0;
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const pageIds = paginatedCandidates
    .map((c) => c._id || "")
    .filter(Boolean);
  const allPageSelected =
    pageIds.length > 0 && pageIds.every((id) => selectedIds.has(id));

  const togglePage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allPageSelected) {
        pageIds.forEach((id) => next.delete(id));
      } else {
        pageIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const selectAllFiltered = () => {
    setSelectedIds(new Set(candidates.map((c) => c._id || "").filter(Boolean)));
  };

  const selectedItems = candidates.filter((c) =>
    selectedIds.has(c._id || "")
  );
  const selectedTotalCost = selectedItems.reduce(
    (sum, item) => sum + getQtyNumber(item) * Math.max(0, Number(item.cost ?? 0)),
    0
  );

  const runRestock = async (entries: BulkRestockEntry[], isSingleId?: string) => {
    setFeedback(null);
    if (entries.length === 0) {
      setFeedback({
        type: "error",
        text: "Ingresa una cantidad mayor a 0 para reponer.",
      });
      return;
    }

    if (isSingleId) setRowBusyId(isSingleId);
    else setSubmitting(true);

    try {
      const result = await onBulkRestock(entries);
      const succeededIds = new Set(result.updated.map((u) => String(u._id)));

      if (succeededIds.size > 0) {
        setSelectedIds((prev) => {
          const next = new Set(prev);
          succeededIds.forEach((id) => next.delete(id));
          return next;
        });
        setCustomQtys((prev) => {
          const next = { ...prev };
          succeededIds.forEach((id) => {
            delete next[id];
          });
          return next;
        });
      }

      if (result.errors.length > 0 && result.updated.length > 0) {
        setFeedback({
          type: "error",
          text: `Se ingresaron ${result.updated.length} insumo(s), pero ${result.errors.length} fallaron.`,
        });
      } else if (result.errors.length > 0) {
        setFeedback({
          type: "error",
          text: result.errors[0]?.reason || "No se pudo completar la reposición.",
        });
      } else {
        setFeedback({
          type: "success",
          text: `Stock ingresado correctamente para ${result.updated.length} insumo${
            result.updated.length === 1 ? "" : "s"
          }.`,
        });
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Error al confirmar el ingreso de stock.",
      });
    } finally {
      setSubmitting(false);
      setRowBusyId(null);
    }
  };

  const handleConfirmSelected = () => {
    const entries: BulkRestockEntry[] = selectedItems
      .map((item) => ({
        id: item._id || "",
        quantity: getQtyNumber(item),
        reason: "Reposición masiva",
      }))
      .filter((e) => e.id && e.quantity > 0);
    void runRestock(entries);
  };

  const handleRestockSingle = (item: InventoryItem) => {
    const id = item._id || "";
    const qty = getQtyNumber(item);
    if (!id || qty <= 0) {
      setFeedback({
        type: "error",
        text: `Define una cantidad mayor a 0 para ${item.name}.`,
      });
      return;
    }
    void runRestock([{ id, quantity: qty, reason: "Reposición rápida" }], id);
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
      const qty = getQtyNumber(item);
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

  const totalPendingAll = items.filter((i) => getStockStatus(i) !== "optimal").length;

  if (totalPendingAll === 0) {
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
      <div className="dash-panel p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-[var(--dash-text)]">
            Lista de reposición sugerida ({candidates.length})
          </h2>
          <p className="text-xs text-[var(--dash-text-muted)] dash-tabular mt-0.5">
            {selectedItems.length > 0
              ? `${selectedItems.length} seleccionados · costo estimado ${formatCurrency(selectedTotalCost)}`
              : "Usa 'Reponer' por fila o selecciona varios para ingreso masivo."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search
              size={13}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)]"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar insumo o proveedor..."
              className="w-full h-9 pl-8 pr-7 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:outline-none focus:border-[var(--dash-gold-border)]"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                aria-label="Limpiar búsqueda"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
              >
                <X size={12} />
              </button>
            )}
          </div>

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
            onClick={handleConfirmSelected}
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

      {/* Banner de feedback inline */}
      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl border text-xs font-medium ${
            feedback.type === "success"
              ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
              : "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]"
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 size={14} />
            ) : (
              <AlertCircle size={14} />
            )}
            {feedback.text}
          </span>
          <button
            type="button"
            aria-label="Cerrar aviso"
            onClick={() => setFeedback(null)}
            className="opacity-75 hover:opacity-100"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Aviso selección de todos los filtrados */}
      {allPageSelected &&
        candidates.length > paginatedCandidates.length &&
        selectedIds.size < candidates.length && (
          <div className="px-4 py-2 rounded-xl border border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-xs text-[var(--dash-accent-text)] flex items-center justify-between gap-2">
            <span>
              Seleccionaste los {paginatedCandidates.length} insumos de esta página.
            </span>
            <button
              type="button"
              onClick={selectAllFiltered}
              className="font-semibold underline hover:opacity-80"
            >
              Seleccionar los {candidates.length} pendientes
            </button>
          </div>
        )}

      {/* Tabla de reposición paginada */}
      <div className="dash-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[11px] font-semibold text-[var(--dash-text-muted)]">
                <th className="py-2.5 px-4 w-10">
                  <input
                    type="checkbox"
                    checked={allPageSelected}
                    onChange={togglePage}
                    aria-label="Seleccionar página actual"
                  />
                </th>
                <th className="py-2.5 px-3">Insumo</th>
                <th className="py-2.5 px-3">Proveedor</th>
                <th className="py-2.5 px-3">Stock actual</th>
                <th className="py-2.5 px-3">Cantidad a ingresar</th>
                <th className="py-2.5 px-3 text-right">Costo est.</th>
                <th className="py-2.5 px-4 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--dash-border)] text-xs">
              {paginatedCandidates.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 text-center text-[var(--dash-text-muted)]"
                  >
                    No hay insumos que coincidan con la búsqueda.
                  </td>
                </tr>
              ) : (
                paginatedCandidates.map((item) => {
                  const id = item._id || "";
                  const status = getStockStatus(item);
                  const meta = STOCK_STATUS_META[status];
                  const qtyStr = getQtyString(item);
                  const qtyNum = getQtyNumber(item);
                  const estCost = qtyNum * Math.max(0, Number(item.cost ?? 0));
                  const usages = getRecipeUsages(item);
                  const isBusy = rowBusyId === id;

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
                            value={qtyStr}
                            onChange={(e) =>
                              setCustomQtys((prev) => ({
                                ...prev,
                                [id]: e.target.value,
                              }))
                            }
                            className="w-24 h-8 px-2.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs font-semibold text-[var(--dash-text)] dash-tabular focus:outline-none focus:border-[var(--dash-gold-border)]"
                          />
                          <span className="text-[11px] text-[var(--dash-text-muted)]">
                            {item.unit}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-[var(--dash-text)] dash-tabular">
                        {formatCurrency(estCost)}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={isBusy || submitting}
                          onClick={() => handleRestockSingle(item)}
                          className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg text-[11px] font-semibold border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] hover:opacity-90 disabled:opacity-50"
                        >
                          {isBusy ? (
                            <Loader2 size={11} className="animate-spin" />
                          ) : (
                            <Plus size={11} />
                          )}
                          Reponer
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <InventoryPagination
        page={safePage}
        pageSize={PAGE_SIZE}
        totalItems={candidates.length}
        onPageChange={setPage}
        itemLabel="insumos por reponer"
      />
    </div>
  );
}
