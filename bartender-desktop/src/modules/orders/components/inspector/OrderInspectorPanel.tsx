import { BookOpen, Layers } from "lucide-react";
import { useOrderItemInspector } from "../../hooks/useOrderItemInspector";
import type { Order, OrderItem, OrderItemStatus, SelectedOrderItemRef } from "../../types/order";
import OrderItemDetailView from "./OrderItemDetailView";
import OrderItemRecipeSpecs from "./OrderItemRecipeSpecs";
import OrderItemStockList from "./OrderItemStockList";
import OrderQueueOverview from "./OrderQueueOverview";

interface OrderInspectorPanelProps {
  selectedItem: SelectedOrderItemRef | null;
  actionLoadingKey: string | null;
  stats: {
    totalActive: number;
    pendingCount: number;
    inProgressCount: number;
    barItemsCount: number;
    kitchenItemsCount: number;
    readyItemsCount: number;
    nextPendingOrder: Order | null;
  };
  onItemStatusChange: (
    orderId: string,
    itemId: string,
    status: Exclude<OrderItemStatus, "cancelled">
  ) => void;
  onSelectItem: (order: Order, item: OrderItem) => void;
  onStartOrder: (orderId: string) => void;
  onClearSelection: () => void;
}

function InspectorBody({
  selectedItem,
  actionLoadingKey,
  stats,
  onItemStatusChange,
  onSelectItem,
  onStartOrder,
  onClearSelection,
}: OrderInspectorPanelProps) {
  const { recipe, loading, error } = useOrderItemInspector(selectedItem?.item || null);

  if (!selectedItem) {
    return (
      <OrderQueueOverview
        stats={stats}
        onFocusOrderFirstItem={onSelectItem}
        onStartOrder={onStartOrder}
      />
    );
  }

  const isUpdating = actionLoadingKey === `item:${selectedItem.itemId}`;

  return (
    <div className="space-y-4">
      <OrderItemDetailView
        order={selectedItem.order}
        item={selectedItem.item}
        isUpdating={isUpdating}
        onStatusChange={onItemStatusChange}
        onCloseSelection={onClearSelection}
      />

      {selectedItem.item.type === "menu" ? (
        <div className="flex items-start gap-2 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 text-xs text-[var(--dash-text-muted)]">
          <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[var(--dash-accent-text)]" />
          <p className="leading-relaxed">
            Este ítem representa un menú completo; sus platos y bebidas individuales también figuran en la comanda para despacho por estación.
          </p>
        </div>
      ) : loading ? (
        <div className="space-y-3 opacity-60" aria-busy="true" aria-label="Cargando ficha técnica">
          <div className="grid grid-cols-2 gap-2">
            <div className="h-14 rounded-lg bg-[var(--dash-surface-elevated)]" />
            <div className="h-14 rounded-lg bg-[var(--dash-surface-elevated)]" />
          </div>
          <div className="h-24 rounded-lg bg-[var(--dash-surface-elevated)]" />
          <div className="h-20 rounded-lg bg-[var(--dash-surface-elevated)]" />
        </div>
      ) : error ? (
        <p className="rounded-lg border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] px-3 py-2 text-xs text-[var(--dash-danger-text)]">
          {error}
        </p>
      ) : recipe ? (
        <>
          <OrderItemRecipeSpecs recipe={recipe} />
          <OrderItemStockList
            recipe={recipe}
            quantityMultiplier={selectedItem.item.quantity || 1}
          />
        </>
      ) : (
        <div className="flex items-start gap-2 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 text-xs text-[var(--dash-text-muted)]">
          <BookOpen className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="leading-relaxed">
            Producto de despacho directo sin ficha de receta compuesta vinculada.
          </p>
        </div>
      )}
    </div>
  );
}

export default function OrderInspectorPanel(props: OrderInspectorPanelProps) {
  return (
    <>
      {/* Panel lateral fijo en escritorio ancho */}
      <aside
        aria-label="Inspector de pedido"
        className="hidden xl:flex xl:w-[356px] xl:shrink-0 xl:flex-col dash-panel p-4 max-h-[calc(100vh-12rem)] sticky top-4 overflow-y-auto dash-scrollbar"
      >
        <InspectorBody {...props} />
      </aside>

      {/* Drawer accesible en pantallas menores a xl cuando hay un ítem seleccionado */}
      {props.selectedItem && (
        <div
          className="fixed inset-0 z-50 flex justify-end xl:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Detalle del ítem seleccionado"
        >
          <button
            type="button"
            aria-label="Cerrar panel de detalle"
            onClick={props.onClearSelection}
            className="fixed inset-0 bg-black/65"
          />
          <div className="relative z-10 h-full w-full max-w-sm overflow-y-auto border-l border-[var(--dash-border)] bg-[var(--dash-surface)] p-4 dash-scrollbar">
            <InspectorBody {...props} />
          </div>
        </div>
      )}
    </>
  );
}
