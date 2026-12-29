import { useEffect } from "react";
import { Check, Loader2, ShieldAlert, X } from "lucide-react";
import type { PendingDiscountRecord } from "../../types/discounts";
import { formatCurrency, getReasonLabel } from "../../utils/discountFormatters";

interface PendingApprovalsModalProps {
  isOpen: boolean;
  approvals: PendingDiscountRecord[];
  busyId: string | null;
  onClose: () => void;
  onApprove: (item: PendingDiscountRecord) => void;
  onReject: (id: string) => void;
}

export default function PendingApprovalsModal({
  isOpen,
  approvals,
  busyId,
  onClose,
  onApprove,
  onReject,
}: PendingApprovalsModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Aprobaciones pendientes de descuentos"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[85vh] overflow-hidden flex flex-col rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--dash-border)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg border border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)] flex items-center justify-center">
              <ShieldAlert size={16} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[var(--dash-text)]">
                Aprobaciones pendientes ({approvals.length})
              </h2>
              <p className="text-[11px] text-[var(--dash-text-muted)]">
                Descuentos que superan el umbral operativo estándar.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="p-1.5 rounded-lg text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-surface-subtle)]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {approvals.length === 0 ? (
            <p className="text-xs text-[var(--dash-text-muted)] text-center py-8">
              No hay solicitudes pendientes de autorización.
            </p>
          ) : (
            approvals.map((item) => {
              const isBusy = busyId === item._id;
              return (
                <div
                  key={item._id}
                  className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[var(--dash-text)]">
                        {getReasonLabel(item.reason)} · {item.approvalStage}
                      </p>
                      <p className="text-[11px] text-[var(--dash-text-muted)]">
                        Solicitado por {item.appliedBy?.name || "Personal"}
                      </p>
                      {item.note && (
                        <p className="text-[11px] text-[var(--dash-text-secondary)] mt-1">
                          {item.note}
                        </p>
                      )}
                    </div>
                    <span className="text-sm font-bold text-[var(--dash-gold-text)] dash-tabular shrink-0">
                      -{formatCurrency(item.amountApplied)}
                    </span>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() => onReject(item._id)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)] disabled:opacity-40"
                    >
                      Rechazar
                    </button>
                    <button
                      type="button"
                      disabled={busyId !== null}
                      onClick={() => onApprove(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] disabled:opacity-40"
                    >
                      {isBusy ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                      Autorizar
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
