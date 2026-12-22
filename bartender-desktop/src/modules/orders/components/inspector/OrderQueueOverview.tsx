import { ArrowRight, CheckCircle2, ChefHat, ClipboardList, Wine } from "lucide-react";
import type { Order, OrderItem } from "../../types/order";
import { getOrderId, getTableDisplay } from "../../utils/orderFormatters";
import { formatElapsedDuration } from "../../utils/orderTime";

interface OrderQueueOverviewProps {
  stats: {
    totalActive: number;
    pendingCount: number;
    inProgressCount: number;
    barItemsCount: number;
    kitchenItemsCount: number;
    readyItemsCount: number;
    nextPendingOrder: Order | null;
  };
  onFocusOrderFirstItem: (order: Order, item: OrderItem) => void;
  onStartOrder: (orderId: string) => void;
}

export default function OrderQueueOverview({
  stats,
  onFocusOrderFirstItem,
  onStartOrder,
}: OrderQueueOverviewProps) {
  const nextOrder = stats.nextPendingOrder;
  const nextOrderTable = nextOrder ? getTableDisplay(nextOrder) : null;
  const nextOrderTime = nextOrder ? formatElapsedDuration(nextOrder.createdAt) : null;
  const nextFirstItem = nextOrder?.items?.[0] || null;

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 border-b border-[var(--dash-border)] pb-3.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]">
          <ClipboardList className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-sm font-bold text-[var(--dash-text)]">
            Inspector de estación
          </h2>
          <p className="mt-0.5 text-xs text-[var(--dash-text-muted)] leading-relaxed">
            Selecciona cualquier producto de una comanda para ver su ficha técnica, pasos e insumos disponibles.
          </p>
        </div>
      </div>

      {/* Carga en estaciones */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold text-[var(--dash-text-secondary)]">
          Carga actual en servicio
        </h3>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3">
            <div className="flex items-center gap-1.5 text-xs text-[var(--dash-gold-text)] font-medium">
              <Wine className="h-3.5 w-3.5" />
              <span>Barra</span>
            </div>
            <p className="mt-1.5 text-xl font-bold text-[var(--dash-text)] dash-tabular">
              {stats.barItemsCount}
            </p>
            <p className="text-[11px] text-[var(--dash-text-muted)]">
              {stats.barItemsCount === 1 ? "bebida en cola" : "bebidas en cola"}
            </p>
          </div>

          <div className="rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3">
            <div className="flex items-center gap-1.5 text-xs text-[var(--dash-warning-text)] font-medium">
              <ChefHat className="h-3.5 w-3.5" />
              <span>Cocina</span>
            </div>
            <p className="mt-1.5 text-xl font-bold text-[var(--dash-text)] dash-tabular">
              {stats.kitchenItemsCount}
            </p>
            <p className="text-[11px] text-[var(--dash-text-muted)]">
              {stats.kitchenItemsCount === 1 ? "plato en cola" : "platos en cola"}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-lg border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] px-3 py-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--dash-success-text)]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Ítems listos para retirar</span>
          </span>
          <span className="font-bold text-[var(--dash-success-text)] dash-tabular">
            {stats.readyItemsCount}
          </span>
        </div>
      </div>

      {/* Siguiente pendiente prioritaria */}
      {nextOrder && nextOrderTable && nextOrderTime && (
        <div className="space-y-2.5 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--dash-text-secondary)]">
              Siguiente en espera
            </span>
            <span className="text-xs font-semibold text-[var(--dash-text-muted)] dash-tabular">
              {nextOrderTime.text}
            </span>
          </div>

          <div>
            <p className="text-sm font-bold text-[var(--dash-text)]">
              {nextOrderTable.title} · {nextOrderTable.zoneLabel}
            </p>
            <p className="mt-0.5 text-xs text-[var(--dash-text-muted)] dash-tabular">
              {nextOrder.items.length}{" "}
              {nextOrder.items.length === 1 ? "ítem pendiente" : "ítems pendientes"}
            </p>
          </div>

          <div className="flex flex-col gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => onStartOrder(getOrderId(nextOrder))}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--dash-success)] text-[var(--dash-on-accent)] px-3 py-2 text-xs font-semibold hover:brightness-105 transition-all min-h-[36px]"
            >
              <span>Iniciar comanda</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            {nextFirstItem && (
              <button
                type="button"
                onClick={() => onFocusOrderFirstItem(nextOrder, nextFirstItem)}
                className="inline-flex items-center justify-center rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] px-3 py-2 text-xs font-medium text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] transition-colors min-h-[34px]"
              >
                Inspeccionar primer ítem
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
