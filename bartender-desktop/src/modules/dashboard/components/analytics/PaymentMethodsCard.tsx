import { CreditCard } from "lucide-react";
import type { PaymentSummary } from "../../types/dashboard.types";
import { formatCurrency } from "../../utils/formatters";
import SectionState from "../shared/SectionState";

interface PaymentMethodsCardProps {
  payments: PaymentSummary | null;
}

export default function PaymentMethodsCard({ payments }: PaymentMethodsCardProps) {
  const totalAmount = payments?.totalAmount ?? 0;

  const methods = [
    { label: "Efectivo", amount: payments?.cashAmount ?? 0, color: "#4A9D6B" },
    { label: "Transferencia", amount: payments?.transferAmount ?? 0, color: "#5A92B8" },
    { label: "Tarjeta", amount: payments?.cardAmount ?? 0, color: "#D98A2B" },
    {
      label: "QR y billeteras",
      amount: (payments?.qrAmount ?? 0) + (payments?.walletAmount ?? 0),
      color: "#B8B0A6",
    },
  ].filter((m) => m.amount > 0);

  return (
    <section className="dash-panel p-5 space-y-4">
      <div>
        <h3 className="text-base font-bold text-[#F4EFEA]">¿Cómo pagaron los clientes?</h3>
        <p className="text-xs text-[#91887E] mt-0.5 dash-tabular">
          {payments && payments.totalPayments > 0
            ? `${payments.totalPayments} cobros completados · ${formatCurrency(totalAmount)}`
            : "Desglose por medio de cobro"}
        </p>
      </div>

      {!payments || totalAmount <= 0 || methods.length === 0 ? (
        <SectionState
          status="empty"
          title="Sin cobros completados en el período"
          description="El reparto entre efectivo, transferencia y tarjeta aparecerá cuando se cierren cuentas."
          icon={<CreditCard size={20} />}
        />
      ) : (
        <div className="space-y-3">
          {methods.map((m) => {
            const pct = Math.round((m.amount / totalAmount) * 100);
            return (
              <div key={m.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#B8B0A6] font-medium">{m.label}</span>
                  <span className="text-[#F4EFEA] font-semibold dash-tabular">
                    {formatCurrency(m.amount)}{" "}
                    <span className="text-xs text-[#91887E] font-normal">({pct}%)</span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#221F1C] overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${pct}%`, backgroundColor: m.color }}
                  />
                </div>
              </div>
            );
          })}

          {payments.topTables.length > 0 && (
            <div className="pt-3 border-t border-[#2E2A26]">
              <p className="text-xs font-semibold text-[#91887E] mb-2">
                Mesas con mayor consumo
              </p>
              <div className="flex flex-wrap gap-2">
                {payments.topTables.slice(0, 4).map((t) => (
                  <span
                    key={t.tableId}
                    className="text-xs px-2.5 py-1 rounded-md bg-[#221F1C] border border-[#2E2A26] text-[#F4EFEA] dash-tabular"
                  >
                    Mesa {t.tableNumber}: {formatCurrency(t.revenue)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
