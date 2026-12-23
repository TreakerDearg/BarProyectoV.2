import { useEffect } from "react";
import { Calendar, X } from "lucide-react";
import type { Reservation, ReservationStatus } from "../../types/reservation";
import ReservationOverview from "./ReservationOverview";
import ReservationTimeline from "./ReservationTimeline";
import ReservationDietaryBox from "./ReservationDietaryBox";
import ReservationActions from "./ReservationActions";

interface ReservationInspectorPanelProps {
  reservation: Reservation | null;
  nowMs: number;
  busyAction: string | null;
  isAdminOrManager: boolean;
  onClose: () => void;
  onStatusChange: (id: string, status: ReservationStatus) => Promise<void>;
  onEdit: (reservation: Reservation) => void;
  onDelete: (id: string) => Promise<void>;
  onOpenWhatsapp: (reservation: Reservation) => void;
  onNavigateToTable?: (tableId: string) => void;
}

export default function ReservationInspectorPanel({
  reservation,
  nowMs,
  busyAction,
  isAdminOrManager,
  onClose,
  onStatusChange,
  onEdit,
  onDelete,
  onOpenWhatsapp,
  onNavigateToTable,
}: ReservationInspectorPanelProps) {
  useEffect(() => {
    if (!reservation) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [reservation, onClose]);

  const bodyContent = reservation ? (
    <div className="space-y-4">
      <ReservationOverview
        reservation={reservation}
        nowMs={nowMs}
        onNavigateToTable={onNavigateToTable}
      />
      <ReservationDietaryBox restrictions={reservation.guestDietaryRestrictions} />
      <ReservationTimeline reservation={reservation} />
      <ReservationActions
        reservation={reservation}
        busyAction={busyAction}
        isAdminOrManager={isAdminOrManager}
        onStatusChange={onStatusChange}
        onEdit={onEdit}
        onDelete={onDelete}
        onOpenWhatsapp={onOpenWhatsapp}
        onNavigateToTable={onNavigateToTable}
      />
    </div>
  ) : (
    <div className="flex flex-col items-center justify-center text-center py-16 px-4">
      <div className="w-11 h-11 rounded-full border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] flex items-center justify-center text-[var(--dash-text-muted)] mb-3">
        <Calendar size={18} />
      </div>
      <p className="text-sm font-medium text-[var(--dash-text)]">
        Sin reserva seleccionada
      </p>
      <p className="text-xs text-[var(--dash-text-muted)] mt-1 max-w-[230px]">
        Selecciona una reserva de la lista para ver horario, mesa asignada y acciones rápidas.
      </p>
    </div>
  );

  return (
    <>
      {/* Inspector fijo en escritorio */}
      <aside
        aria-label="Detalle de reserva"
        className="hidden xl:flex xl:flex-col xl:w-[390px] shrink-0 rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface)] p-4 h-fit sticky top-4"
      >
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-[var(--dash-border)]">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--dash-text-muted)]">
            Detalle de reserva
          </span>
          {reservation && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Limpiar selección"
              className="p-1 rounded-lg text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-surface-subtle)] transition-colors"
            >
              <X size={15} />
            </button>
          )}
        </div>
        {bodyContent}
      </aside>

      {/* Drawer en pantallas menores a xl */}
      {reservation && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Detalle de reserva"
          className="xl:hidden fixed inset-0 z-50 flex justify-end"
        >
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onClose}
          />
          <div className="relative z-10 w-full max-w-md h-full overflow-y-auto border-l border-[var(--dash-border)] bg-[var(--dash-surface)] p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[var(--dash-border)]">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--dash-text-muted)]">
                Detalle de reserva
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar panel"
                className="p-1.5 rounded-lg text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-surface-subtle)]"
              >
                <X size={16} />
              </button>
            </div>
            {bodyContent}
          </div>
        </div>
      )}
    </>
  );
}
