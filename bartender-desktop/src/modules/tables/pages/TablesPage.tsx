import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { useTablesWorkspace } from "../hooks/useTablesWorkspace";
import { useSalonTutorial } from "../../salon/hooks/useSalonTutorial";
import SalonFlowTutorial from "../../salon/components/SalonFlowTutorial";
import OrderForm from "../../orders/components/OrderForm";
import TablesToolbar from "../components/header/TablesToolbar";
import TablesFiltersBar from "../components/header/TablesFiltersBar";
import FloorWorkspace from "../components/floor/FloorWorkspace";
import TableInspectorPanel from "../components/inspector/TableInspectorPanel";
import TableFormModal from "../components/modals/TableFormModal";
import PaymentMethodSelector from "../components/modals/PaymentMethodSelector";
import PaymentHistory from "../components/modals/PaymentHistory";
import ReceiptModal from "../components/modals/ReceiptModal";
import TableAnalyticsDashboard from "../components/modals/TableAnalyticsDashboard";

export default function TablesPage() {
  const {
    tables,
    filteredTables,
    selectedTable,
    setSelectedTableId,
    loading,
    busyAction,
    error,
    clearError,
    toastMessage,
    stats,
    view,
    setView,
    density,
    setDensity,
    locationFilter,
    setLocationFilter,
    statusFilter,
    setStatusFilter,
    search,
    setSearch,
    isEditLayoutMode,
    setIsEditLayoutMode,
    formTargetTable,
    setFormTargetTable,
    isOrderOpen,
    setIsOrderOpen,
    isPaymentHistoryOpen,
    setIsPaymentHistoryOpen,
    isReceiptModalOpen,
    setIsReceiptModalOpen,
    isAnalyticsOpen,
    setIsAnalyticsOpen,
    isPaymentSelectorOpen,
    setIsPaymentSelectorOpen,
    payments,
    selectedReceipt,
    sessionBalanceDue,
    fetchTables,
    handleOpenTable,
    handleCloseTable,
    handleReleaseMaintenance,
    handleSaveTable,
    handleDeleteTable,
    handleLayoutChange,
    handleAddTag,
    handleRemoveTag,
    handleOpenPaymentHistory,
    handleViewReceipt,
    handleStartOrder,
    handleOpenCheckout,
    handleCheckoutSubmit,
    handleApplyTableDiscount,
    seatTableReservation,
    openReservationLink,
  } = useTablesWorkspace();

  const {
    isOpen: salonTutorialOpen,
    openTutorial,
    closeTutorial,
    completeTutorial,
  } = useSalonTutorial(true);

  const hasFilters = Boolean(
    locationFilter !== "all" || statusFilter !== "all" || search.trim()
  );

  const clearFilters = () => {
    setLocationFilter("all");
    setStatusFilter("all");
    setSearch("");
  };

  return (
    <div className="mx-auto flex w-full max-w-[1680px] flex-1 flex-col gap-5 pb-6">
      <SalonFlowTutorial
        isOpen={salonTutorialOpen}
        onClose={closeTutorial}
        onComplete={completeTutorial}
      />

      {/* Cabecera */}
      <TablesToolbar
        stats={stats}
        view={view}
        onViewChange={(next) => {
          setView(next);
          if (next === "grid") setIsEditLayoutMode(false);
        }}
        density={density}
        onDensityChange={setDensity}
        loading={loading}
        onRefresh={() => fetchTables(false)}
        onNewTable={() => setFormTargetTable(null)}
        onOpenTutorial={openTutorial}
      />

      {/* Filtros y KPIs opcionales */}
      <TablesFiltersBar
        tables={tables}
        locationFilter={locationFilter}
        onLocationChange={setLocationFilter}
        statusFilter={statusFilter}
        onStatusChange={setStatusFilter}
        search={search}
        onSearchChange={setSearch}
        density={density}
        stats={stats}
      />

      {/* Banner de error */}
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] px-4 py-3 text-sm text-[var(--dash-danger-text)]"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={clearError}
            aria-label="Cerrar error"
            className="rounded p-1 hover:brightness-110"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Área principal: Salón + Inspector */}
      <div className="flex flex-1 items-start gap-5 min-h-0">
        <FloorWorkspace
          tables={filteredTables}
          loading={loading}
          selectedTable={selectedTable}
          view={view === "spatial" ? "spatial" : "grid"}
          isEditMode={view === "spatial" && isEditLayoutMode}
          hasFilters={hasFilters}
          onSelect={(t) => setSelectedTableId(t._id)}
          onToggleEditMode={() => setIsEditLayoutMode((prev) => !prev)}
          onLayoutChange={handleLayoutChange}
          onCreateTable={() => setFormTargetTable(null)}
          onClearFilters={clearFilters}
        />

        <TableInspectorPanel
          table={selectedTable}
          view={view === "spatial" ? "spatial" : "grid"}
          busyAction={busyAction}
          stats={stats}
          onSelectTable={(t) => setSelectedTableId(t?._id || null)}
          onOpen={handleOpenTable}
          onCloseTable={handleCloseTable}
          onReleaseMaintenance={handleReleaseMaintenance}
          onEdit={(t) => setFormTargetTable(t)}
          onResize={handleSaveTable}
          onDelete={handleDeleteTable}
          onOrder={handleStartOrder}
          onCheckout={handleOpenCheckout}
          onSeatReservation={() => {
            if (selectedTable) seatTableReservation(selectedTable);
          }}
          onViewReservation={openReservationLink}
          onViewPaymentHistory={handleOpenPaymentHistory}
          onViewAnalytics={() => setIsAnalyticsOpen(true)}
          onAddTag={handleAddTag}
          onRemoveTag={handleRemoveTag}
        />
      </div>

      {/* Modal crear / editar mesa */}
      {formTargetTable !== undefined && (
        <TableFormModal
          table={formTargetTable}
          existingTables={tables}
          onSave={handleSaveTable}
          onClose={() => setFormTargetTable(undefined)}
        />
      )}

      {/* Modal nueva comanda vinculada a mesa */}
      {isOrderOpen && selectedTable && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`Nueva comanda para Mesa #${selectedTable.number}`}
        >
          <div className="w-full max-w-5xl">
            <OrderForm
              tableId={selectedTable._id}
              tableNumber={selectedTable.number}
              sessionId={selectedTable.currentSessionId || ""}
              onClose={() => setIsOrderOpen(false)}
              onSuccess={() => fetchTables(true)}
            />
          </div>
        </div>
      )}

      {/* Modal historial de pagos */}
      {isPaymentHistoryOpen && selectedTable && (
        <PaymentHistory
          tableId={selectedTable._id}
          tableNumber={selectedTable.number}
          payments={payments}
          onClose={() => setIsPaymentHistoryOpen(false)}
          onReceiptClick={handleViewReceipt}
        />
      )}

      {/* Modal recibo */}
      {isReceiptModalOpen && selectedReceipt && (
        <ReceiptModal
          receipt={selectedReceipt}
          onClose={() => setIsReceiptModalOpen(false)}
        />
      )}

      {/* Modal analítica */}
      {isAnalyticsOpen && selectedTable && (
        <TableAnalyticsDashboard
          tableId={selectedTable._id}
          onClose={() => setIsAnalyticsOpen(false)}
        />
      )}

      {/* Modal cobro POS */}
      {isPaymentSelectorOpen && selectedTable?.currentSessionId && (
        <PaymentMethodSelector
          tableId={selectedTable._id}
          sessionId={selectedTable.currentSessionId}
          balanceDue={sessionBalanceDue}
          subtotal={sessionBalanceDue}
          tableNumber={selectedTable.number}
          orders={selectedTable.orders || []}
          discounts={(selectedTable.orders || [])
            .filter((o) => o.sessionStatus === "open")
            .flatMap((o) =>
              (o.discounts || []).length > 0
                ? (o.discounts || []).map((d) => ({
                    _id: d._id,
                    orderId: o._id,
                    amount: d.amount,
                    type: d.type,
                    reason: d.reason,
                    note: d.note,
                    promotionName: d.promotionName,
                  }))
                : (o.discountTotal ?? o.discountAmount ?? 0) > 0
                  ? [
                      {
                        orderId: o._id,
                        amount: Number(o.discountTotal ?? o.discountAmount ?? 0),
                        type: o.discountType || "PERCENT",
                        reason: o.discountReason || "Descuento",
                        promotionName: o.promotionName,
                      },
                    ]
                  : []
            )}
          onApplyDiscount={handleApplyTableDiscount}
          onSelect={handleCheckoutSubmit}
          onClose={() => setIsPaymentSelectorOpen(false)}
        />
      )}

      {/* Toast operativo */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-[var(--dash-success-border)] bg-[var(--dash-surface)] px-5 py-3 text-xs sm:text-sm font-semibold text-[var(--dash-success-text)] shadow-xl"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
