import { useState } from "react";
import { AlertTriangle, ClipboardList, Lock, Pencil, Play, Trash2, Users, Wallet, XCircle } from "lucide-react";
import type { Table } from "../../types/table";
import {
  formatCurrency,
  formatMaintenanceRemaining,
  getTableFinancials,
} from "../../utils/tableFormatters";

interface TableInspectorActionsProps {
  table: Table;
  busyAction: string | null;
  onOpen: (id: string) => void;
  onClose: (id: string) => void;
  onReleaseMaintenance: (id: string) => void;
  onEdit: (table: Table) => void;
  onDelete: (id: string) => void;
  onOrder: () => void;
  onCheckout: () => void;
  onSeatReservation: () => void;
}

export default function TableInspectorActions({
  table,
  busyAction,
  onOpen,
  onClose,
  onReleaseMaintenance,
  onEdit,
  onDelete,
  onOrder,
  onCheckout,
  onSeatReservation,
}: TableInspectorActionsProps) {
  const [confirmMode, setConfirmMode] = useState<"close" | "delete" | null>(null);

  const { balanceDue } = getTableFinancials(table);
  const openOrders = table.orders?.filter((o) => o.sessionStatus === "open") || [];
  const hasPreparingOrders = openOrders.some(
    (o) => o.status === "pending" || o.status === "in-progress"
  );
  const canCheckout = openOrders.length > 0 && !hasPreparingOrders && balanceDue > 0.01;
  const isBusy = Boolean(busyAction);

  if (confirmMode) {
    const isClose = confirmMode === "close";
    return (
      <div className="border-t border-[var(--dash-border)] pt-3.5 space-y-2.5">
        <div className="flex items-start gap-2 rounded-lg border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] p-2.5 text-xs text-[var(--dash-danger-text)]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="leading-snug">
            {isClose
              ? balanceDue > 0.01
                ? `Queda un saldo pendiente de ${formatCurrency(balanceDue)}. ¿Cerrar mesa y pasar a limpieza (5 min)?`
                : "¿Cerrar la sesión y pasar esta mesa a limpieza (5 min)?"
              : `¿Eliminar la Mesa #${table.number}? Esta acción es permanente.`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => setConfirmMode(null)}
            className="flex-1 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] h-9 text-xs font-semibold text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              setConfirmMode(null);
              if (isClose) onClose(table._id);
              else onDelete(table._id);
            }}
            className="flex-1 rounded-lg bg-[var(--dash-danger)] text-[#09090B] h-9 text-xs font-bold hover:brightness-110"
          >
            {isClose ? "Sí, cerrar" : "Sí, eliminar"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="border-t border-[var(--dash-border)] pt-3.5 space-y-2">
      {table.status === "available" && (
        <button
          type="button"
          disabled={isBusy}
          onClick={() => onOpen(table._id)}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--dash-success)] text-[#09090B] text-sm font-bold hover:brightness-105 transition-all disabled:opacity-50"
        >
          <Play className="h-4 w-4 fill-current" />
          <span>Abrir mesa</span>
        </button>
      )}

      {table.status === "reserved" && (
        <button
          type="button"
          disabled={isBusy}
          onClick={onSeatReservation}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--dash-accent)] hover:bg-[var(--dash-accent-hover)] text-[var(--dash-on-accent)] text-sm font-semibold transition-colors disabled:opacity-50"
        >
          <Users className="h-4 w-4" />
          <span>Sentar clientes</span>
        </button>
      )}

      {table.status === "occupied" && (
        <>
          <button
            type="button"
            disabled={isBusy}
            onClick={onOrder}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--dash-accent)] hover:bg-[var(--dash-accent-hover)] text-[var(--dash-on-accent)] text-sm font-semibold transition-colors disabled:opacity-50"
          >
            <ClipboardList className="h-4 w-4" />
            <span>Nueva comanda</span>
          </button>

          <button
            type="button"
            disabled={isBusy || !canCheckout}
            onClick={onCheckout}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--dash-gold)] text-[#09090B] text-sm font-bold hover:brightness-105 transition-all disabled:opacity-40"
          >
            <Wallet className="h-4 w-4" />
            <span>Cobrar cuenta</span>
          </button>

          {hasPreparingOrders && (
            <p className="flex items-center gap-1.5 rounded-lg border border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] px-3 py-1.5 text-[11px] text-[var(--dash-warning-text)]">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>Hay comandas en preparación antes de cobrar.</span>
            </p>
          )}

          <button
            type="button"
            disabled={isBusy}
            onClick={() => setConfirmMode("close")}
            className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-xs font-semibold text-[var(--dash-danger-text)] hover:brightness-110 transition-all"
          >
            <XCircle className="h-3.5 w-3.5" />
            <span>Cerrar mesa</span>
          </button>
        </>
      )}

      {table.status === "maintenance" && (
        <div className="space-y-2">
          <div className="flex items-center justify-center gap-2 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] px-3 py-2.5 text-xs font-semibold text-[var(--dash-danger-text)]">
            <Lock className="h-3.5 w-3.5" />
            <span>{formatMaintenanceRemaining(table.maintenanceUntil)}</span>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onReleaseMaintenance(table._id)}
            className="inline-flex h-9 w-full items-center justify-center rounded-xl border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-xs font-semibold text-[var(--dash-success-text)] hover:brightness-110 disabled:opacity-50"
          >
            Finalizar limpieza y liberar
          </button>
        </div>
      )}

      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={() => onEdit(table)}
          className="inline-flex flex-1 h-9 items-center justify-center gap-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs font-semibold text-[var(--dash-text-secondary)] hover:border-[var(--dash-border-strong)] hover:text-[var(--dash-text)] transition-colors"
        >
          <Pencil className="h-3.5 w-3.5" />
          <span>Editar</span>
        </button>

        {table.status !== "occupied" && table.status !== "reserved" && (
          <button
            type="button"
            onClick={() => setConfirmMode("delete")}
            className="inline-flex flex-1 h-9 items-center justify-center gap-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs font-semibold text-[var(--dash-danger-text)] hover:border-[var(--dash-danger-border)] transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Eliminar</span>
          </button>
        )}
      </div>
    </div>
  );
}
