import { useState } from "react";
import {
  CheckCircle2,
  Armchair,
  Flag,
  UserX,
  XCircle,
  Pencil,
  Trash2,
  MessageCircle,
  ExternalLink,
} from "lucide-react";
import type { Reservation, ReservationStatus } from "../../types/reservation";
import { getReservationId, getReservationTableId } from "../../utils/reservationFormatters";

interface ReservationActionsProps {
  reservation: Reservation;
  busyAction: string | null;
  isAdminOrManager: boolean;
  onStatusChange: (id: string, status: ReservationStatus) => Promise<void>;
  onEdit: (reservation: Reservation) => void;
  onDelete: (id: string) => Promise<void>;
  onOpenWhatsapp: (reservation: Reservation) => void;
  onNavigateToTable?: (tableId: string) => void;
}

export default function ReservationActions({
  reservation,
  busyAction,
  isAdminOrManager,
  onStatusChange,
  onEdit,
  onDelete,
  onOpenWhatsapp,
  onNavigateToTable,
}: ReservationActionsProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const id = getReservationId(reservation);
  const confirmDelete = confirmDeleteId === id;
  const tableId = getReservationTableId(reservation);
  const isBusy = busyAction !== null;
  const isFinal =
    reservation.status === "completed" ||
    reservation.status === "cancelled" ||
    reservation.status === "no-show";

  return (
    <div className="space-y-3 pt-2 border-t border-[var(--dash-border)]">
      {/* Acciones principales según estado */}
      {reservation.status === "pending" && (
        <div className="space-y-2">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onStatusChange(id, "confirmed")}
            className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            <CheckCircle2 size={15} />
            Confirmar reserva
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onStatusChange(id, "seated")}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)] hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              <Armchair size={14} />
              Sentar ahora
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onStatusChange(id, "cancelled")}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)] hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              <XCircle size={14} />
              Cancelar
            </button>
          </div>
        </div>
      )}

      {reservation.status === "confirmed" && (
        <div className="space-y-2">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onStatusChange(id, "seated")}
            className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            <Armchair size={15} />
            Sentar en mesa
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onStatusChange(id, "no-show")}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] disabled:opacity-50 transition-colors"
            >
              <UserX size={14} />
              No asistió
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onStatusChange(id, "cancelled")}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)] hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              <XCircle size={14} />
              Cancelar
            </button>
          </div>
        </div>
      )}

      {reservation.status === "seated" && (
        <div className="space-y-2">
          {tableId && onNavigateToTable && (
            <button
              type="button"
              onClick={() => onNavigateToTable(tableId)}
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90 transition-opacity"
            >
              <ExternalLink size={15} />
              Abrir mesa en Salón
            </button>
          )}
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onStatusChange(id, "completed")}
            className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)] hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            <Flag size={14} />
            Finalizar reserva
          </button>
        </div>
      )}

      {/* Acciones secundarias */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onOpenWhatsapp(reservation)}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] hover:border-[var(--dash-gold-border)] transition-colors"
        >
          <MessageCircle size={14} />
          WhatsApp
        </button>

        {(!isFinal || isAdminOrManager) && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onEdit(reservation)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] hover:border-[var(--dash-gold-border)] disabled:opacity-50 transition-colors"
          >
            <Pencil size={14} />
            Editar
          </button>
        )}
      </div>

      {/* Eliminación segura en 2 pasos */}
      {(isAdminOrManager || reservation.status === "pending" || reservation.status === "cancelled") && (
        <div>
          {!confirmDelete ? (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => setConfirmDeleteId(id)}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium text-[var(--dash-text-muted)] hover:text-[var(--dash-danger-text)] hover:bg-[var(--dash-danger-tint)] transition-colors"
            >
              <Trash2 size={13} />
              Eliminar registro
            </button>
          ) : (
            <div className="rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] p-2.5 space-y-2">
              <p className="text-[11px] font-medium text-[var(--dash-danger-text)] text-center">
                Esta acción quita la reserva de forma permanente.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => setConfirmDeleteId(null)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onDelete(id)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--dash-danger)] text-white hover:opacity-90 disabled:opacity-50"
                >
                  Confirmar
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
