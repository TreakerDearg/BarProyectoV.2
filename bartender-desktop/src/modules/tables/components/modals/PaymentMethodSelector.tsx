import { useEffect, useState } from "react";
import {
  Check,
  CreditCard,
  DollarSign,
  Loader2,
  Smartphone,
  Split,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";
import {
  getAvailablePaymentMethods,
  getPaymentErrorMessage,
  isNetworkError,
  PaymentServiceError,
  type PaymentMethodId,
} from "../../services/tableService";
import { formatCurrency } from "../../utils/tableFormatters";
import DiscountModal, { type TableDiscountSubmission } from "./DiscountModal";
import type { TableOrder } from "../../types/table";

interface AvailableMethodItem {
  _id: string;
  method: string;
  displayName: string;
  description: string;
  isAvailable: boolean;
  priority: number;
}

interface PaymentDetailsPayload {
  amountPaid?: number;
  totalSplits?: number;
  method?: PaymentMethodId;
  cardDetails?: {
    lastFour: string;
    cardType: "visa" | "mastercard" | "amex" | "other";
  };
  notes?: string;
}

interface PaymentMethodSelectorProps {
  tableId: string;
  sessionId: string;
  balanceDue: number;
  tableNumber?: number;
  orders?: TableOrder[];
  onSelect: (method: PaymentMethodId, data?: PaymentDetailsPayload) => void;
  onClose: () => void;
  onApplyDiscount?: (discount: TableDiscountSubmission) => Promise<void> | void;
  discounts?: Array<{
    _id?: string;
    orderId?: string;
    amount: number;
    type: string;
    reason: string;
    note?: string;
    promotionName?: string;
  }>;
  subtotal?: number;
}

const DEFAULT_METHODS: AvailableMethodItem[] = [
  { _id: "cash", method: "cash", displayName: "Efectivo", description: "Pago en caja", isAvailable: true, priority: 100 },
  { _id: "card", method: "card", displayName: "Tarjeta", description: "Débito o crédito", isAvailable: true, priority: 90 },
  { _id: "transfer", method: "transfer", displayName: "Transferencia", description: "QR o alias bancario", isAvailable: true, priority: 80 },
  { _id: "split", method: "split", displayName: "Dividir cuenta", description: "Entre comensales", isAvailable: true, priority: 70 },
];

export default function PaymentMethodSelector({
  balanceDue,
  tableNumber,
  orders = [],
  onSelect,
  onClose,
  onApplyDiscount,
  discounts = [],
  subtotal = balanceDue,
}: PaymentMethodSelectorProps) {
  const [methods, setMethods] = useState<AvailableMethodItem[]>(DEFAULT_METHODS);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodId | null>("cash");
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [cashAmountPaid, setCashAmountPaid] = useState(balanceDue);
  const [cardDetails, setCardDetails] = useState<{
    lastFour: string;
    cardType: "visa" | "mastercard" | "amex" | "other";
  }>({ lastFour: "", cardType: "visa" });
  const [totalSplits, setTotalSplits] = useState(2);
  const [isDiscountModalOpen, setIsDiscountModalOpen] = useState(false);

  useEffect(() => {
    setCashAmountPaid(balanceDue);
  }, [balanceDue]);

  useEffect(() => {
    const loadMethods = async () => {
      try {
        setLoading(true);
        const res = await getAvailablePaymentMethods();
        if (Array.isArray(res) && res.length > 0) {
          setMethods(
            res.map((m) => ({
              _id: m.id,
              method: m.id,
              displayName: m.name,
              description: m.description,
              isAvailable: !m.disabled,
              priority: 100,
            }))
          );
        }
      } catch (err) {
        if (err instanceof PaymentServiceError) {
          console.error(getPaymentErrorMessage(err), isNetworkError(err));
        }
        setMethods(DEFAULT_METHODS);
      } finally {
        setLoading(false);
      }
    };
    loadMethods();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const getIcon = (method: string) => {
    if (method === "cash") return DollarSign;
    if (method === "card" || method === "transfer") return CreditCard;
    if (method === "split") return Split;
    if (method === "wallet") return Smartphone;
    return Wallet;
  };

  const handleProcess = () => {
    setFormError(null);
    if (!selectedMethod) {
      setFormError("Elige un medio de pago para continuar");
      return;
    }
    if (selectedMethod === "cash") {
      if (cashAmountPaid < balanceDue) {
        setFormError(`El efectivo recibido debe cubrir ${formatCurrency(balanceDue)}`);
        return;
      }
      onSelect("cash", { amountPaid: cashAmountPaid });
      return;
    }
    if (selectedMethod === "card") {
      if (!/^\d{4}$/.test(cardDetails.lastFour)) {
        setFormError("Ingresa los últimos 4 dígitos numéricos de la tarjeta");
        return;
      }
      onSelect("card", { cardDetails });
      return;
    }
    if (selectedMethod === "split") {
      onSelect("split", { totalSplits, method: "cash" });
      return;
    }
    onSelect(selectedMethod);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Cobrar cuenta de mesa"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-2xl flex-col md:flex-row overflow-hidden rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface)] shadow-2xl max-h-[90vh]"
      >
        {/* Resumen izquierdo */}
        <div className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-6 flex flex-col gap-4">
          {tableNumber != null && (
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--dash-gold)] text-lg font-bold text-[#09090B] dash-tabular">
                {String(tableNumber).padStart(2, "0")}
              </div>
              <div>
                <p className="text-sm font-bold text-[var(--dash-text)]">
                  Mesa #{String(tableNumber).padStart(2, "0")}
                </p>
                <p className="text-xs text-[var(--dash-text-muted)]">Cierre de cuenta</p>
              </div>
            </div>
          )}

          <div>
            <p className="text-xs text-[var(--dash-text-muted)]">Total a cobrar</p>
            <p className="mt-1 text-3xl font-bold text-[var(--dash-text)] dash-tabular">
              {formatCurrency(balanceDue)}
            </p>
          </div>

          {discounts.length > 0 && (
            <div className="rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] p-3 text-xs space-y-1">
              <p className="font-semibold text-[var(--dash-gold-text)]">Descuentos</p>
              {discounts.map((d, idx) => (
                <div key={idx} className="flex justify-between gap-2">
                  <span className="text-[var(--dash-text-secondary)] truncate">
                    {d.promotionName || d.reason}
                  </span>
                  <span className="font-bold text-[var(--dash-gold-text)] dash-tabular shrink-0">
                    -{formatCurrency(d.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {selectedMethod === "cash" && cashAmountPaid >= balanceDue && (
            <div className="rounded-xl border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] p-3">
              <p className="text-xs text-[var(--dash-success-text)]">Vuelto a entregar</p>
              <p className="mt-0.5 text-2xl font-bold text-[var(--dash-success-text)] dash-tabular">
                {formatCurrency(cashAmountPaid - balanceDue)}
              </p>
            </div>
          )}

          {selectedMethod === "split" && (
            <div className="rounded-xl border border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] p-3">
              <p className="text-xs text-[var(--dash-accent-text)]">
                Por comensal ({totalSplits} personas)
              </p>
              <p className="mt-0.5 text-2xl font-bold text-[var(--dash-accent-text)] dash-tabular">
                {formatCurrency(balanceDue / totalSplits)}
              </p>
            </div>
          )}

          {onApplyDiscount && (
            <button
              type="button"
              onClick={() => setIsDiscountModalOpen(true)}
              className="mt-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] py-2 text-xs font-semibold text-[var(--dash-gold-text)] hover:brightness-110"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Aplicar descuento</span>
            </button>
          )}
        </div>

        {/* Derecha: medios */}
        <div className="flex flex-1 flex-col min-w-0">
          <div className="flex items-center justify-between border-b border-[var(--dash-border)] px-6 py-4">
            <div>
              <h2 className="text-base font-bold text-[var(--dash-text)]">
                Medio de pago
              </h2>
              <p className="text-xs text-[var(--dash-text-muted)]">
                Elige cómo se liquida la sesión
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar selector de pago"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-4 dash-scrollbar">
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-[var(--dash-text-muted)]">
                <Loader2 className="h-5 w-5 animate-spin text-[var(--dash-accent)]" />
                <span>Cargando métodos de cobro...</span>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  {methods
                    .filter((m) => m.isAvailable)
                    .sort((a, b) => b.priority - a.priority)
                    .map((m) => {
                      const Icon = getIcon(m.method);
                      const active = selectedMethod === m.method;
                      return (
                        <button
                          key={m._id}
                          type="button"
                          onClick={() => {
                            setSelectedMethod(m.method as PaymentMethodId);
                            setFormError(null);
                          }}
                          className={`relative flex flex-col items-center gap-2 rounded-xl border p-4 text-center transition-colors ${
                            active
                              ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-text)]"
                              : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:border-[var(--dash-border-strong)]"
                          }`}
                        >
                          <div
                            className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                              active
                                ? "bg-[var(--dash-gold)] text-[#09090B]"
                                : "bg-[var(--dash-surface)] text-[var(--dash-text-muted)]"
                            }`}
                          >
                            <Icon className="h-5 w-5" />
                          </div>
                          <span className="text-xs font-bold">{m.displayName}</span>
                        </button>
                      );
                    })}
                </div>

                {selectedMethod && (
                  <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-4 space-y-3">
                    {selectedMethod === "cash" && (
                      <div>
                        <label
                          htmlFor="cash-paid-input"
                          className="block text-xs font-semibold text-[var(--dash-text-secondary)] mb-1.5"
                        >
                          Monto entregado en efectivo
                        </label>
                        <input
                          id="cash-paid-input"
                          type="number"
                          min={0}
                          step="0.01"
                          value={cashAmountPaid}
                          onChange={(e) => setCashAmountPaid(parseFloat(e.target.value) || 0)}
                          className="h-10 w-full rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface)] px-3 text-base font-bold text-[var(--dash-text)] dash-tabular focus:border-[var(--dash-accent)] focus:outline-none"
                        />
                      </div>
                    )}

                    {selectedMethod === "card" && (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="card-last-four"
                            className="block text-xs font-semibold text-[var(--dash-text-secondary)] mb-1.5"
                          >
                            Últimos 4 dígitos
                          </label>
                          <input
                            id="card-last-four"
                            type="text"
                            maxLength={4}
                            value={cardDetails.lastFour}
                            placeholder="1234"
                            onChange={(e) =>
                              setCardDetails((p) => ({
                                ...p,
                                lastFour: e.target.value.replace(/\D/g, ""),
                              }))
                            }
                            className="h-10 w-full rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface)] px-3 text-sm font-bold text-[var(--dash-text)] dash-tabular focus:border-[var(--dash-accent)] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="card-brand-select"
                            className="block text-xs font-semibold text-[var(--dash-text-secondary)] mb-1.5"
                          >
                            Red / Tarjeta
                          </label>
                          <select
                            id="card-brand-select"
                            value={cardDetails.cardType}
                            onChange={(e) =>
                              setCardDetails((p) => ({
                                ...p,
                                cardType: e.target.value as "visa" | "mastercard" | "amex" | "other",
                              }))
                            }
                            className="dash-select w-full"
                          >
                            <option value="visa">Visa</option>
                            <option value="mastercard">Mastercard</option>
                            <option value="amex">American Express</option>
                            <option value="other">Otra</option>
                          </select>
                        </div>
                      </div>
                    )}

                    {selectedMethod === "split" && (
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-xs font-semibold text-[var(--dash-text-secondary)]">
                          Dividir entre
                        </span>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setTotalSplits((n) => Math.max(2, n - 1))}
                            className="h-9 w-9 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] font-bold text-[var(--dash-text)]"
                          >
                            -
                          </button>
                          <span className="w-8 text-center text-xl font-bold text-[var(--dash-accent-text)] dash-tabular">
                            {totalSplits}
                          </span>
                          <button
                            type="button"
                            onClick={() => setTotalSplits((n) => Math.min(12, n + 1))}
                            className="h-9 w-9 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] font-bold text-[var(--dash-text)]"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    )}

                    {selectedMethod === "transfer" && (
                      <p className="text-xs text-[var(--dash-text-muted)]">
                        Verifica la acreditación de la transferencia antes de confirmar el cierre.
                      </p>
                    )}

                    {formError && (
                      <div className="rounded-lg border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] px-3 py-2 text-xs text-[var(--dash-danger-text)]">
                        {formError}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleProcess}
                      className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--dash-gold)] text-sm font-bold text-[#09090B] hover:brightness-105 transition-all"
                    >
                      <Check className="h-4 w-4" />
                      <span>Confirmar cobro</span>
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {isDiscountModalOpen && (
        <DiscountModal
          subtotal={subtotal}
          orders={orders}
          onApplyDiscount={async (discount) => {
            await onApplyDiscount?.(discount);
            setIsDiscountModalOpen(false);
          }}
          onClose={() => setIsDiscountModalOpen(false)}
        />
      )}
    </div>
  );
}
