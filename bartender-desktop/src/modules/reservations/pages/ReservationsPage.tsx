import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Calendar,
  ExternalLink,
  Plus,
  X,
} from "lucide-react";
import { useReservationsWorkspace } from "../hooks/useReservationsWorkspace";
import { getReservationId } from "../utils/reservationFormatters";
import ReservationsToolbar from "../components/header/ReservationsToolbar";
import ReservationsFiltersBar from "../components/header/ReservationsFiltersBar";
import ReservationsRadarStrip from "../components/list/ReservationsRadarStrip";
import ReservationCard from "../components/list/ReservationCard";
import ReservationInspectorPanel from "../components/inspector/ReservationInspectorPanel";
import ReservationFormModal from "../components/modals/ReservationFormModal";
import WhatsappModal from "../components/modals/WhatsappModal";

export default function ReservationsPage() {
  const navigate = useNavigate();
  const ws = useReservationsWorkspace();

  return (
    <div className="min-h-full p-4 sm:p-6 space-y-5 text-[var(--dash-text)]">
      {/* Cabecera operativa */}
      <ReservationsToolbar
        counts={{
          pending: ws.counts.pending,
          confirmed: ws.counts.confirmed,
        }}
        expectedCoversToday={ws.stats.expectedCoversToday}
        expiredPendingCount={ws.stats.expiredPendingCount}
        isAdminOrManager={ws.isAdminOrManager}
        salonMode={ws.salonMode}
        onModeChange={ws.setSalonMode}
        loading={ws.loading}
        cleaningUp={ws.busyAction === "cleanup"}
        onCleanupExpired={ws.handleCleanupExpired}
        onRefresh={() => ws.fetchReservations()}
        onNewReservation={ws.openCreateForm}
      />

      {/* Avisos de estado */}
      {ws.error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-xs font-medium text-[var(--dash-danger-text)]"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle size={15} />
            {ws.error}
          </span>
          <button
            type="button"
            onClick={ws.clearError}
            aria-label="Cerrar aviso"
            className="p-1 rounded-lg hover:bg-black/10"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {ws.toastMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-xs font-medium text-[var(--dash-success-text)]"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 size={15} />
            {ws.toastMessage}
          </span>
          {ws.postSeatTableId && (
            <button
              type="button"
              onClick={ws.openPostSeatTable}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--dash-gold)] text-[#09090b] font-semibold hover:opacity-90 transition-opacity"
            >
              Abrir mesa y comanda
              <ExternalLink size={12} />
            </button>
          )}
        </div>
      )}

      {/* Filtros, tabs y métricas opcionales */}
      <ReservationsFiltersBar
        reservations={ws.reservations}
        activeView={ws.activeView}
        onViewChange={ws.setActiveView}
        counts={ws.counts}
        selectedDate={ws.selectedFilterDate}
        onSelectDate={ws.setSelectedFilterDate}
        searchQuery={ws.searchQuery}
        onSearchChange={ws.setSearchQuery}
        showVIPOnly={ws.showVIPOnly}
        onToggleVIP={() => ws.setShowVIPOnly((v) => !v)}
        salonMode={ws.salonMode}
        stats={ws.stats}
      />

      {/* Radar del día en modo métricas */}
      {ws.salonMode === "metricas" && (
        <ReservationsRadarStrip
          items={ws.stats.radarToday}
          nowMs={ws.nowMs}
          selectedId={ws.selectedId}
          onSelect={(r) => ws.setSelectedId(getReservationId(r))}
        />
      )}

      {/* Workspace principal: lista + inspector */}
      <div className="flex items-start gap-5">
        <div className="flex-1 min-w-0 space-y-4">
          {ws.loading && ws.reservations.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-32 rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface)] animate-pulse"
                />
              ))}
            </div>
          ) : ws.paginatedItems.length === 0 ? (
            <div className="dash-panel flex flex-col items-center justify-center text-center py-14 px-6">
              <div className="w-11 h-11 rounded-full border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] flex items-center justify-center text-[var(--dash-text-muted)] mb-3">
                <Calendar size={18} />
              </div>
              <p className="text-sm font-semibold text-[var(--dash-text)]">
                Sin reservas para mostrar
              </p>
              <p className="text-xs text-[var(--dash-text-muted)] mt-1 max-w-sm">
                {ws.searchQuery || ws.selectedFilterDate || ws.showVIPOnly
                  ? "Prueba limpiar el buscador o seleccionar otra fecha en la agenda."
                  : "Registra una nueva reserva o cambia de pestaña para revisar el historial."}
              </p>
              {!ws.searchQuery && !ws.selectedFilterDate && !ws.showVIPOnly && (
                <button
                  type="button"
                  onClick={ws.openCreateForm}
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90 transition-opacity"
                >
                  <Plus size={14} />
                  Nueva reserva
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-3">
                {ws.paginatedItems.map((reservation) => {
                  const id = getReservationId(reservation);
                  return (
                    <ReservationCard
                      key={id}
                      reservation={reservation}
                      selected={ws.selectedId === id}
                      highlighted={ws.highlightId === id}
                      nowMs={ws.nowMs}
                      onSelect={() => ws.setSelectedId(id)}
                    />
                  );
                })}
              </div>

              {ws.totalPages > 1 && (
                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs text-[var(--dash-text-muted)] dash-tabular">
                    Página {ws.currentPage} de {ws.totalPages} ({ws.filteredReservations.length} reservas)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={ws.currentPage <= 1}
                      onClick={() => ws.setCurrentPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] disabled:opacity-40 transition-colors"
                    >
                      <ChevronLeft size={14} />
                      Anterior
                    </button>
                    <button
                      type="button"
                      disabled={ws.currentPage >= ws.totalPages}
                      onClick={() =>
                        ws.setCurrentPage((p) => Math.min(ws.totalPages, p + 1))
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] disabled:opacity-40 transition-colors"
                    >
                      Siguiente
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Inspector lateral / drawer */}
        <ReservationInspectorPanel
          reservation={ws.selectedReservation}
          nowMs={ws.nowMs}
          busyAction={ws.busyAction}
          isAdminOrManager={ws.isAdminOrManager}
          onClose={() => ws.setSelectedId(null)}
          onStatusChange={ws.handleStatusChange}
          onEdit={ws.openEditForm}
          onDelete={ws.handleDelete}
          onOpenWhatsapp={(r) => ws.setWhatsappTarget(r)}
          onNavigateToTable={(tableId) => navigate(`/tables?table=${tableId}`)}
        />
      </div>

      {/* Modal de creación / edición */}
      <ReservationFormModal
        isOpen={ws.isFormOpen}
        initialReservation={ws.editingReservation}
        busy={ws.busyAction === "save"}
        onClose={ws.closeForm}
        onSave={ws.handleSave}
      />

      {/* Modal de WhatsApp */}
      <WhatsappModal
        reservation={ws.whatsappTarget}
        onClose={() => ws.setWhatsappTarget(null)}
      />
    </div>
  );
}
