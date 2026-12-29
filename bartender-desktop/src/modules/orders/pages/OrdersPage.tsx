import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, ChefHat, Plus, RotateCcw, X } from "lucide-react";
import { useOrders } from "../hooks/useOrders";
import { getOrderId, getOrderItemId } from "../utils/orderFormatters";
import type { Order } from "../types/order";
import OrdersToolbar from "../components/header/OrdersToolbar";
import OrdersTabsBar from "../components/header/OrdersTabsBar";
import OrderTicketCard from "../components/kds/OrderTicketCard";
import OrderInspectorPanel from "../components/inspector/OrderInspectorPanel";
import NewOrderTablePicker from "../components/creator/NewOrderTablePicker";
import OrderEditModal from "../components/editor/OrderEditModal";

export default function OrdersPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const isHistoryRoute = location.pathname.endsWith("/history");

  const {
    filteredOrders,
    counts,
    stats,
    loading,
    error,
    clearError,
    activeTab,
    setActiveTab,
    stationFilter,
    setStationFilter,
    search,
    setSearch,
    tableFilter,
    setTableFilter,
    availableTables,
    salonMode,
    setSalonMode,
    selectedItem,
    setSelectedItem,
    actionLoadingKey,
    refresh,
    handleOrderStatus,
    handleItemStatus,
    handleDeleteOrder,
  } = useOrders(isHistoryRoute ? "history" : "pending");

  const [showNewOrder, setShowNewOrder] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);

  useEffect(() => {
    setActiveTab(isHistoryRoute ? "history" : "pending");
  }, [isHistoryRoute, setActiveTab]);

  const hasFilters = Boolean(search.trim() || tableFilter || stationFilter !== "all");

  const clearFilters = () => {
    setSearch("");
    setTableFilter(null);
    setStationFilter("all");
  };

  return (
    <div className="mx-auto flex w-full max-w-[1680px] flex-1 flex-col gap-5 pb-6">
      {/* Toolbar superior */}
      <OrdersToolbar
        totalActive={stats.totalActive}
        barItemsCount={stats.barItemsCount}
        kitchenItemsCount={stats.kitchenItemsCount}
        stationFilter={stationFilter}
        onStationChange={setStationFilter}
        salonMode={salonMode}
        onModeChange={setSalonMode}
        onRefresh={refresh}
        loading={loading}
        onNewOrder={() => setShowNewOrder(true)}
      />

      {/* Tabs, búsqueda, mesas activas y KPIs opcionales */}
      <OrdersTabsBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        counts={counts}
        search={search}
        onSearchChange={setSearch}
        tableFilter={tableFilter}
        onTableFilterChange={setTableFilter}
        availableTables={availableTables}
        salonMode={salonMode}
        stats={stats}
      />

      {/* Banner de error recuperable */}
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] px-4 py-3 text-sm text-[var(--dash-danger-text)]"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={refresh}
              className="rounded-lg border border-[var(--dash-danger-border)] px-3 py-1 text-xs font-semibold hover:brightness-110"
            >
              Reintentar
            </button>
            <button
              type="button"
              onClick={clearError}
              aria-label="Ocultar aviso de error"
              className="rounded p-1 hover:brightness-110"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Área operativa principal: Cola KDS + Inspector lateral */}
      <div className="flex flex-1 items-start gap-5 min-h-0">
        <section className="flex-1 min-w-0" aria-label="Cola de comandas">
          {loading && filteredOrders.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4 opacity-60" aria-busy="true">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="dash-panel h-72 p-5 space-y-4"
                >
                  <div className="h-12 rounded-lg bg-[var(--dash-surface-elevated)]" />
                  <div className="h-16 rounded-lg bg-[var(--dash-surface-elevated)]" />
                  <div className="h-16 rounded-lg bg-[var(--dash-surface-elevated)]" />
                </div>
              ))}
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="dash-panel flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]">
                <ChefHat className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-base font-bold text-[var(--dash-text)]">
                {hasFilters
                  ? "No hay comandas que coincidan con estos filtros"
                  : activeTab === "pending"
                    ? "Sin comandas pendientes por iniciar"
                    : activeTab === "in-progress"
                      ? "No hay comandas en preparación"
                      : activeTab === "history"
                        ? "El historial de comandas está vacío"
                        : "Todavía no hay comandas registradas"}
              </h2>
              <p className="mt-1.5 max-w-md text-xs sm:text-sm text-[var(--dash-text-muted)] leading-relaxed">
                {hasFilters
                  ? "Prueba limpiando el buscador o seleccionando todas las estaciones y mesas."
                  : "Cuando cargues una comanda desde una mesa abierta o barra aparecerá automáticamente aquí en tiempo real."}
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                {hasFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex items-center gap-2 rounded-lg border border-[var(--dash-border-strong)] bg-[var(--dash-surface-elevated)] px-4 h-10 text-xs sm:text-sm font-semibold text-[var(--dash-text)] hover:border-[var(--dash-accent)] transition-colors"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Limpiar filtros</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowNewOrder(true)}
                    className="inline-flex items-center gap-2 rounded-lg bg-[var(--dash-accent)] hover:bg-[var(--dash-accent-hover)] text-[var(--dash-on-accent)] px-4 h-10 text-xs sm:text-sm font-semibold transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Nueva comanda</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
              {filteredOrders.map((order) => {
                const orderId = getOrderId(order);
                return (
                  <OrderTicketCard
                    key={orderId}
                    order={order}
                    selectedOrderId={selectedItem?.orderId}
                    selectedItemId={selectedItem?.itemId}
                    actionLoadingKey={actionLoadingKey}
                    onSelectItem={(ord, item) =>
                      setSelectedItem({
                        orderId: getOrderId(ord),
                        itemId: getOrderItemId(item),
                        order: ord,
                        item,
                      })
                    }
                    onOrderStatusChange={handleOrderStatus}
                    onItemStatusChange={handleItemStatus}
                    onEditOrder={setEditingOrder}
                    onDeleteOrder={handleDeleteOrder}
                    onApplyDiscount={(ord) =>
                      navigate(`/discounts?view=manual&orderId=${getOrderId(ord)}`)
                    }
                  />
                );
              })}
            </div>
          )}
        </section>

        {/* Inspector derecho técnico / resumen de servicio */}
        <OrderInspectorPanel
          selectedItem={selectedItem}
          actionLoadingKey={actionLoadingKey}
          stats={stats}
          onItemStatusChange={handleItemStatus}
          onSelectItem={(ord, item) =>
            setSelectedItem({
              orderId: getOrderId(ord),
              itemId: getOrderItemId(item),
              order: ord,
              item,
            })
          }
          onStartOrder={(id) => handleOrderStatus(id, "in-progress")}
          onClearSelection={() => setSelectedItem(null)}
        />
      </div>

      {/* Modales POS */}
      {showNewOrder && (
        <NewOrderTablePicker
          onClose={() => setShowNewOrder(false)}
          onSuccess={refresh}
        />
      )}

      {editingOrder && (
        <OrderEditModal
          order={editingOrder}
          onClose={() => setEditingOrder(null)}
          onSuccess={refresh}
        />
      )}
    </div>
  );
}
