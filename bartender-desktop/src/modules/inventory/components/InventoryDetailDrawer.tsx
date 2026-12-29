import { useEffect, useState } from "react";
import {
  BookOpen,
  History,
  Loader2,
  Pencil,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import type { InventoryItem } from "../types/inventory";
import {
  getInventoryMovements,
  type InventoryMovement,
} from "../services/inventoryService";
import {
  STOCK_STATUS_META,
  formatCategoryLabel,
  formatCurrency,
  formatInventoryQty,
  getLocationLabel,
  getRecipeUsages,
  getSectorLabel,
  getStockLevelPercent,
  getStockStatus,
} from "../utils/inventoryHelpers";

type DrawerTab = "summary" | "movements" | "recipes";

interface InventoryDetailDrawerProps {
  item: InventoryItem | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (item: InventoryItem) => void;
  onAdjust: (item: InventoryItem) => void;
  onDelete: (id: string) => Promise<void>;
}

const MOVEMENT_LABEL: Record<InventoryMovement["type"], string> = {
  in: "Entrada",
  out: "Salida",
  waste: "Merma",
  adjustment: "Conteo físico",
  transfer: "Transferencia",
};

export default function InventoryDetailDrawer({
  item,
  isOpen,
  onClose,
  onEdit,
  onAdjust,
  onDelete,
}: InventoryDetailDrawerProps) {
  const [tab, setTab] = useState<DrawerTab>("summary");
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [loadingMovs, setLoadingMovs] = useState(false);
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

  useEffect(() => {
    if (!isOpen || !item?._id || tab !== "movements") return;
    let cancelled = false;
    setLoadingMovs(true);
    void (async () => {
      try {
        const list = await getInventoryMovements(item._id!);
        if (!cancelled) setMovements(list);
      } catch {
        if (!cancelled) setMovements([]);
      } finally {
        if (!cancelled) setLoadingMovs(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isOpen, item?._id, tab]);

  if (!isOpen || !item) return null;

  const status = getStockStatus(item);
  const meta = STOCK_STATUS_META[status];
  const pct = getStockLevelPercent(item);
  const usages = getRecipeUsages(item);
  const totalVal = Math.max(0, Number(item.stock ?? 0)) * Math.max(0, Number(item.cost ?? 0));

  const handleConfirmDelete = async () => {
    if (!item._id) return;
    setDeleting(true);
    try {
      await onDelete(item._id);
      setConfirmDelete(false);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Cerrar detalle"
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-[1px]"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label={item.name}
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--dash-border)] bg-[var(--dash-surface)] shadow-2xl"
      >
        {/* Header */}
        <div className="p-4 border-b border-[var(--dash-border)] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] text-[var(--dash-text-muted)]">
                {formatCategoryLabel(item.category)}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${meta.badgeCls}`}
              >
                {meta.label}
              </span>
            </div>
            <h2 className="text-base font-semibold text-[var(--dash-text)] mt-0.5 truncate">
              {item.name}
            </h2>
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
              { id: "movements", label: "Movimientos" },
              { id: "recipes", label: `Recetas (${usages.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-2 text-xs font-medium border-b-2 transition-colors ${
                tab === t.id
                  ? "border-[var(--dash-gold)] text-[var(--dash-gold-text)]"
                  : "border-transparent text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {tab === "summary" && (
            <>
              <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-4 space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <p className="text-[11px] text-[var(--dash-text-muted)]">
                      Stock actual
                    </p>
                    <p className="text-2xl font-bold text-[var(--dash-text)] dash-tabular">
                      {formatInventoryQty(item.stock, item.unit)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-[var(--dash-text-muted)]">
                      Valorización
                    </p>
                    <p className="text-lg font-bold text-[var(--dash-gold-text)] dash-tabular">
                      {formatCurrency(totalVal)}
                    </p>
                  </div>
                </div>
                <div className="h-2 rounded-full bg-[var(--dash-surface)] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${meta.barCls}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-[var(--dash-text-muted)] dash-tabular">
                  <span>Mínimo: {formatInventoryQty(item.minStock, item.unit)}</span>
                  <span>Máximo: {formatInventoryQty(item.maxStock, item.unit)}</span>
                </div>
              </div>

              <dl className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-[var(--dash-text-muted)]">Sector</dt>
                  <dd className="font-medium text-[var(--dash-text)] mt-0.5">
                    {getSectorLabel(item.sector)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--dash-text-muted)]">Ubicación</dt>
                  <dd className="font-medium text-[var(--dash-text)] mt-0.5">
                    {getLocationLabel(item.location)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--dash-text-muted)]">Costo unitario</dt>
                  <dd className="font-medium text-[var(--dash-text)] dash-tabular mt-0.5">
                    {formatCurrency(item.cost)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--dash-text-muted)]">Proveedor</dt>
                  <dd className="font-medium text-[var(--dash-text)] mt-0.5">
                    {item.supplier || "Sin asignar"}
                  </dd>
                </div>
              </dl>

              {item.description && (
                <div className="space-y-1">
                  <h3 className="text-xs font-semibold text-[var(--dash-text)]">
                    Notas internas
                  </h3>
                  <p className="text-xs text-[var(--dash-text-secondary)] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              )}
            </>
          )}

          {tab === "movements" && (
            <div className="space-y-2">
              {loadingMovs ? (
                <div className="py-10 flex items-center justify-center gap-2 text-xs text-[var(--dash-text-muted)]">
                  <Loader2 size={14} className="animate-spin" />
                  Cargando historial...
                </div>
              ) : movements.length === 0 ? (
                <div className="py-10 text-center space-y-1.5">
                  <History size={20} className="mx-auto text-[var(--dash-text-muted)]" />
                  <p className="text-xs text-[var(--dash-text-muted)]">
                    Sin movimientos registrados aún.
                  </p>
                </div>
              ) : (
                movements.map((mov, idx) => (
                  <div
                    key={`${mov.createdAt}-${idx}`}
                    className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[var(--dash-text)]">
                        {MOVEMENT_LABEL[mov.type] || mov.type}
                      </p>
                      <p className="text-[11px] text-[var(--dash-text-muted)] truncate">
                        {mov.reason || "Sin motivo"} ·{" "}
                        {new Date(mov.createdAt).toLocaleString("es-AR", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                    <span
                      className={`font-bold dash-tabular shrink-0 ${
                        mov.type === "in"
                          ? "text-[var(--dash-success-text)]"
                          : mov.type === "waste" || mov.type === "out"
                            ? "text-[var(--dash-danger-text)]"
                            : "text-[var(--dash-gold-text)]"
                      }`}
                    >
                      {mov.type === "in" ? "+" : mov.type === "adjustment" ? "=" : "-"}
                      {formatInventoryQty(mov.quantity, item.unit)}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "recipes" && (
            <div className="space-y-2">
              {usages.length === 0 ? (
                <div className="py-10 text-center space-y-1.5">
                  <BookOpen size={20} className="mx-auto text-[var(--dash-text-muted)]" />
                  <p className="text-xs text-[var(--dash-text-muted)]">
                    Ninguna receta utiliza este insumo todavía.
                  </p>
                </div>
              ) : (
                usages.map((u, idx) => (
                  <div
                    key={`${u.recipeId || idx}`}
                    className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-medium text-[var(--dash-text)]">
                      {u.productName || "Producto sin nombre"}
                    </span>
                    <span className="text-[var(--dash-text-muted)] dash-tabular">
                      {u.quantity} {u.unit || item.unit}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[var(--dash-border)] bg-[var(--dash-surface)] flex items-center justify-between gap-2">
          {confirmDelete ? (
            <>
              <span className="text-xs font-medium text-[var(--dash-danger-text)]">
                ¿Eliminar insumo?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-2 rounded-xl text-xs border border-[var(--dash-border)] text-[var(--dash-text-secondary)]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--dash-danger)] text-white"
                >
                  {deleting ? "..." : "Confirmar"}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  aria-label="Eliminar"
                  className="p-2 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-danger-text)]"
                >
                  <Trash2 size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEdit(item);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)]"
                >
                  <Pencil size={13} />
                  Editar
                </button>
              </div>
              <button
                type="button"
                onClick={() => onAdjust(item)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b]"
              >
                <SlidersHorizontal size={13} />
                Ajustar stock
              </button>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
