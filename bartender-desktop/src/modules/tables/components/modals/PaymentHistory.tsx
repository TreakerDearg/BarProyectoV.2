import { useEffect, useState } from "react";
import { CreditCard, DollarSign, Download, User, X } from "lucide-react";
import type { TableHistoryPayment } from "../../types/table";
import { formatCurrency } from "../../utils/tableFormatters";

interface PaymentHistoryProps {
  tableId: string;
  tableNumber?: number;
  payments: TableHistoryPayment[];
  onClose: () => void;
  onReceiptClick?: (paymentId: string) => void;
}

const METHOD_FILTERS: { id: "all" | TableHistoryPayment["method"]; label: string }[] = [
  { id: "all", label: "Todos" },
  { id: "cash", label: "Efectivo" },
  { id: "card", label: "Tarjeta" },
  { id: "transfer", label: "Transferencia" },
  { id: "split", label: "Dividida" },
];

const METHOD_LABELS: Record<string, string> = {
  cash: "Efectivo",
  card: "Tarjeta",
  transfer: "Transferencia",
  split: "Cuenta dividida",
  partial: "Pago parcial",
};

export default function PaymentHistory({
  tableId,
  tableNumber,
  payments,
  onClose,
  onReceiptClick,
}: PaymentHistoryProps) {
  const [filter, setFilter] = useState<"all" | TableHistoryPayment["method"]>("all");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const filtered = payments.filter((p) => (filter === "all" ? true : p.method === filter));
  const totalAmount = filtered.reduce((acc, p) => acc + p.amount, 0);
  const titleLabel =
    tableNumber != null
      ? `Mesa #${String(tableNumber).padStart(2, "0")}`
      : `Mesa #${tableId.slice(-4).toUpperCase()}`;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Historial de cobros"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface)] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--dash-border)] px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--dash-text)]">
              Historial de cobros · {titleLabel}
            </h2>
            <p className="text-xs text-[var(--dash-text-muted)] dash-tabular">
              {payments.length} {payments.length === 1 ? "pago registrado" : "pagos registrados"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar historial"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-6 py-3">
          <div className="flex flex-wrap gap-1.5">
            {METHOD_FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                      : "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <div className="text-right dash-tabular">
            <span className="text-xs text-[var(--dash-text-muted)] mr-2">Total:</span>
            <span className="text-base font-bold text-[var(--dash-text)]">
              {formatCurrency(totalAmount)}
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-2.5 dash-scrollbar">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <CreditCard className="h-8 w-8 text-[var(--dash-text-muted)] opacity-50" />
              <p className="mt-2.5 text-sm text-[var(--dash-text-muted)]">
                No hay cobros para este filtro.
              </p>
            </div>
          ) : (
            filtered.map((payment) => (
              <div
                key={payment._id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-4"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]">
                    {payment.method === "cash" ? (
                      <DollarSign className="h-4 w-4" />
                    ) : (
                      <CreditCard className="h-4 w-4" />
                    )}
                  </div>
                  <div>
                    <p className="text-base font-bold text-[var(--dash-text)] dash-tabular">
                      {formatCurrency(payment.amount)}
                    </p>
                    <p className="text-xs text-[var(--dash-text-muted)]">
                      {METHOD_LABELS[payment.method] || payment.method} ·{" "}
                      <span className="inline-flex items-center gap-1">
                        <User className="h-3 w-3" />
                        {payment.processedBy?.name || "Caja"}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:flex-col sm:items-end gap-1.5">
                  <span className="text-xs text-[var(--dash-text-muted)] dash-tabular">
                    {new Date(payment.createdAt).toLocaleString("es-AR", {
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  {onReceiptClick && (
                    <button
                      type="button"
                      onClick={() => onReceiptClick(payment._id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--dash-gold-text)] hover:border-[var(--dash-gold-border)]"
                    >
                      <Download className="h-3 w-3" />
                      <span>Recibo</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
