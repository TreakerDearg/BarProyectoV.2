import { BarChart3, ClipboardList, CreditCard, Percent, Receipt } from "lucide-react";
import type { Table } from "../../types/table";
import { formatCurrency, getTableFinancials } from "../../utils/tableFormatters";

interface TableAccountSummaryProps {
  table: Table;
  onViewPaymentHistory: () => void;
  onViewAnalytics: () => void;
}

export default function TableAccountSummary({
  table,
  onViewPaymentHistory,
  onViewAnalytics,
}: TableAccountSummaryProps) {
  const { totalAmount, totalItems, totalPaid, balanceDue } = getTableFinancials(table);
  const itemCounts = table.itemCounts || {};
  const itemEntries = Object.entries(itemCounts);
  const openOrders = table.orders?.filter((o) => o.sessionStatus === "open") || [];
  const totalDiscount = openOrders.reduce(
    (s, o) => s + Number(o.discountTotal ?? o.discountAmount ?? 0),
    0
  );
  const appliedDiscountBadges = openOrders.flatMap((o) => o.discounts || []);

  return (
    <div className="space-y-4">
      {/* Pedidos activos de la sesión */}
      {table.status === "occupied" && (
        <div className="space-y-2 border-b border-[var(--dash-border)] pb-4">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--dash-text-secondary)]">
              <ClipboardList className="h-3.5 w-3.5" />
              <span>Consumo de sesión</span>
            </span>
            <span className="text-[var(--dash-text-muted)] dash-tabular">
              {totalItems} {totalItems === 1 ? "ítem" : "ítems"}
            </span>
          </div>

          {itemEntries.length > 0 ? (
            <ul className="divide-y divide-[var(--dash-border)] rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]">
              {itemEntries.map(([name, qty]) => (
                <li
                  key={name}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <span className="text-[var(--dash-text-secondary)] truncate">{name}</span>
                  <span className="font-bold text-[var(--dash-text)] dash-tabular shrink-0">
                    {qty}x
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[var(--dash-text-muted)]">
              Aún no se cargaron pedidos en esta sesión.
            </p>
          )}

          {totalDiscount > 0 && (
            <div className="space-y-1.5 rounded-lg border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] px-3 py-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--dash-gold-text)]">
                  <Percent className="h-3.5 w-3.5" />
                  Descuentos aplicados
                </span>
                <span className="font-bold text-[var(--dash-gold-text)] dash-tabular">
                  -{formatCurrency(totalDiscount)}
                </span>
              </div>
              {appliedDiscountBadges.length > 0 && (
                <div className="space-y-0.5 pt-1 border-t border-[var(--dash-gold-border)]/40 text-[11px] text-[var(--dash-text-secondary)]">
                  {appliedDiscountBadges.map((d, i) => (
                    <div key={`${d._id || i}`} className="flex justify-between gap-2">
                      <span className="truncate">{d.promotionName || d.reason}</span>
                      <span className="dash-tabular shrink-0">-{formatCurrency(d.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Cuenta y pagos */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs font-semibold text-[var(--dash-text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <CreditCard className="h-3.5 w-3.5" />
            <span>Cuenta y cobros</span>
          </span>
        </div>

        {totalAmount > 0 ? (
          <div className="space-y-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 text-xs">
            <div className="flex justify-between">
              <span className="text-[var(--dash-text-muted)]">Total consumido</span>
              <span className="font-semibold text-[var(--dash-text)] dash-tabular">
                {formatCurrency(totalAmount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--dash-text-muted)]">Abonado</span>
              <span className="font-semibold text-[var(--dash-success-text)] dash-tabular">
                {formatCurrency(totalPaid)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-[var(--dash-border)] pt-2">
              <span className="font-semibold text-[var(--dash-text)]">Saldo pendiente</span>
              <span
                className={`text-sm font-bold dash-tabular ${
                  balanceDue > 0.01
                    ? "text-[var(--dash-gold-text)]"
                    : "text-[var(--dash-success-text)]"
                }`}
              >
                {formatCurrency(balanceDue)}
              </span>
            </div>
          </div>
        ) : (
          <p className="text-xs text-[var(--dash-text-muted)]">
            Sin cargos pendientes en la sesión actual.
          </p>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onViewPaymentHistory}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-3 py-2 text-xs font-semibold text-[var(--dash-text-secondary)] hover:border-[var(--dash-border-strong)] hover:text-[var(--dash-text)] transition-colors min-h-[36px]"
          >
            <Receipt className="h-3.5 w-3.5" />
            <span>Pagos</span>
          </button>
          <button
            type="button"
            onClick={onViewAnalytics}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-3 py-2 text-xs font-semibold text-[var(--dash-text-secondary)] hover:border-[var(--dash-gold-border)] hover:text-[var(--dash-gold-text)] transition-colors min-h-[36px]"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Analítica</span>
          </button>
        </div>
      </div>
    </div>
  );
}
