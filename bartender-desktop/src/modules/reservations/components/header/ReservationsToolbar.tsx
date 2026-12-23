import { ArchiveX, Plus, RefreshCw, SlidersHorizontal } from "lucide-react";
import type { SalonMode } from "../../../../store/salonUiStore";

interface ReservationsToolbarProps {
  counts: {
    pending: number;
    confirmed: number;
  };
  expectedCoversToday: number;
  expiredPendingCount: number;
  isAdminOrManager: boolean;
  salonMode: SalonMode;
  onModeChange: (mode: SalonMode) => void;
  loading: boolean;
  cleaningUp: boolean;
  onCleanupExpired: () => void;
  onRefresh: () => void;
  onNewReservation: () => void;
}

export default function ReservationsToolbar({
  counts,
  expectedCoversToday,
  expiredPendingCount,
  isAdminOrManager,
  salonMode,
  onModeChange,
  loading,
  cleaningUp,
  onCleanupExpired,
  onRefresh,
  onNewReservation,
}: ReservationsToolbarProps) {
  const summaryText = `${counts.confirmed} activas · ${counts.pending} por confirmar · ${expectedCoversToday} cubiertos hoy`;

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--dash-text)]">
          Reservas
        </h1>
        <p className="mt-1 text-sm text-[var(--dash-text-muted)] dash-tabular">
          {summaryText}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {/* Limpiar vencidas (solo admin/manager cuando existen reservas vencidas) */}
        {isAdminOrManager && expiredPendingCount > 0 && (
          <button
            type="button"
            disabled={cleaningUp}
            onClick={onCleanupExpired}
            title="Marcar reservas pasadas sin asistencia como no-show y liberar sus mesas"
            className="inline-flex items-center gap-1.5 rounded-[var(--dash-radius-control)] border border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] px-3 h-10 text-xs font-semibold text-[var(--dash-warning-text)] hover:brightness-110 transition-all disabled:opacity-50 dash-tabular"
          >
            <ArchiveX className="h-3.5 w-3.5" />
            <span>
              {cleaningUp
                ? "Limpiando..."
                : `Limpiar vencidas (${expiredPendingCount})`}
            </span>
          </button>
        )}

        {/* Densidad de vista */}
        <div
          className="inline-flex items-center rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface)] p-1"
          role="group"
          aria-label="Nivel de métricas"
        >
          <button
            type="button"
            onClick={() => onModeChange("simple")}
            className={`inline-flex items-center rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors min-h-[34px] ${
              salonMode === "simple"
                ? "bg-[var(--dash-surface-elevated)] text-[var(--dash-text)] border border-[var(--dash-border-strong)]"
                : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
            }`}
          >
            Esencial
          </button>
          <button
            type="button"
            onClick={() => onModeChange("advanced")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors min-h-[34px] ${
              salonMode === "advanced"
                ? "bg-[var(--dash-surface-elevated)] text-[var(--dash-text)] border border-[var(--dash-border-strong)]"
                : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Métricas</span>
          </button>
        </div>

        {/* Actualizar */}
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          aria-label="Actualizar reservas"
          title="Actualizar reservas"
          className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] hover:border-[var(--dash-border-strong)] hover:text-[var(--dash-text)] transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </button>

        {/* Nueva reserva */}
        <button
          type="button"
          onClick={onNewReservation}
          className="inline-flex items-center gap-2 rounded-[var(--dash-radius-control)] bg-[var(--dash-accent)] hover:bg-[var(--dash-accent-hover)] text-[var(--dash-on-accent)] px-4 h-10 text-sm font-semibold transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Nueva reserva</span>
        </button>
      </div>
    </div>
  );
}
