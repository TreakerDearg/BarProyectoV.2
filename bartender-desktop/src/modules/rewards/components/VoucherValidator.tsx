import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Coins,
  Loader2,
  Package,
  RotateCcw,
  Search,
  User,
  X,
} from "lucide-react";
import type { VoucherValidationResult } from "../types/reward";
import { getOrders } from "../../orders/services/orderService";
import type { Order } from "../../orders/types/order";
import { extractApiErrorMessage } from "../../../utils/apiError";

interface VoucherValidatorProps {
  onValidate: (code: string) => Promise<VoucherValidationResult>;
  onClaim: (
    code: string,
    orderId?: string
  ) => Promise<{ success: boolean; message: string; order?: unknown }>;
  onCancel: (code: string) => Promise<{ refundedPoints: number }>;
  onSuccess?: () => void;
}

export default function VoucherValidator({
  onValidate,
  onClaim,
  onCancel,
  onSuccess,
}: VoucherValidatorProps) {
  const [code, setCode] = useState("");
  const [validating, setValidating] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [voucher, setVoucher] = useState<VoucherValidationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [activeOrders, setActiveOrders] = useState<Order[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState("");

  useEffect(() => {
    getOrders()
      .then((data) => {
        const active = (Array.isArray(data) ? data : []).filter(
          (o) => o.status === "pending" || o.status === "in-progress"
        );
        setActiveOrders(active);
      })
      .catch(() => {});
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setValidating(true);
    setError(null);
    setSuccessMessage(null);
    setVoucher(null);
    setConfirmCancel(false);
    try {
      const result = await onValidate(code.trim());
      setVoucher(result);
    } catch (err) {
      setError(extractApiErrorMessage(err, "No se encontró ningún cupón con ese código."));
    } finally {
      setValidating(false);
    }
  };

  const handleClaim = async () => {
    if (!voucher) return;
    setClaiming(true);
    setError(null);
    try {
      const res = await onClaim(voucher.code, selectedOrderId || undefined);
      setSuccessMessage(res.message || `Cupón #${voucher.code} entregado correctamente.`);
      setVoucher(null);
      setCode("");
      setSelectedOrderId("");
      onSuccess?.();
    } catch (err) {
      setError(extractApiErrorMessage(err, "No se pudo procesar el canje del cupón."));
    } finally {
      setClaiming(false);
    }
  };

  const handleCancelVoucher = async () => {
    if (!voucher) return;
    setCancelling(true);
    setError(null);
    try {
      const res = await onCancel(voucher.code);
      setSuccessMessage(
        `Cupón #${voucher.code} cancelado. Se reembolsaron ${res.refundedPoints} pts al cliente.`
      );
      setVoucher(null);
      setCode("");
      setConfirmCancel(false);
      onSuccess?.();
    } catch (err) {
      setError(extractApiErrorMessage(err, "No se pudo cancelar el cupón."));
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="dash-panel p-5 max-w-3xl mx-auto space-y-5">
      <div>
        <h2 className="text-sm font-semibold text-[var(--dash-text)] inline-flex items-center gap-2">
          <Search size={16} className="text-[var(--dash-gold-text)]" />
          Validador y canje en barra
        </h2>
        <p className="text-xs text-[var(--dash-text-muted)] mt-0.5">
          Ingresa el código mostrado en la app móvil del cliente (ejemplo: REW-8K4P2M).
        </p>
      </div>

      <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="REW-XXXXXX"
            className="w-full h-10 pl-3.5 pr-9 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-sm font-mono uppercase tracking-wider text-[var(--dash-text)] focus:outline-none focus:border-[var(--dash-gold-border)]"
          />
          {code && (
            <button
              type="button"
              aria-label="Limpiar código"
              onClick={() => {
                setCode("");
                setVoucher(null);
                setError(null);
                setConfirmCancel(false);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
            >
              <X size={15} />
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={validating || !code.trim()}
          className="h-10 px-5 rounded-xl bg-[var(--dash-gold)] text-[#09090b] text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          {validating ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
          Verificar
        </button>
      </form>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-xs text-[var(--dash-danger-text)]"
        >
          <AlertCircle size={15} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-xs text-[var(--dash-success-text)]"
        >
          <CheckCircle2 size={15} className="shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {voucher && (
        <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--dash-border)]">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] font-mono text-xs font-bold">
                #{voucher.code}
              </span>
              <span className="text-[11px] text-[var(--dash-text-muted)] dash-tabular">
                {new Date(voucher.redeemedAt).toLocaleString("es-AR")}
              </span>
            </div>

            <span
              className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${
                voucher.status === "pending"
                  ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                  : voucher.status === "claimed"
                    ? "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]"
                    : "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]"
              }`}
            >
              {voucher.status === "pending"
                ? "Disponible para canjear"
                : voucher.status === "claimed"
                  ? "Ya canjeado"
                  : "Cancelado"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface)] space-y-1">
              <span className="text-[10px] font-medium text-[var(--dash-text-muted)] inline-flex items-center gap-1">
                <User size={11} /> Titular
              </span>
              <p className="font-semibold text-[var(--dash-text)]">{voucher.user.name}</p>
              {voucher.user.email && (
                <p className="text-[11px] text-[var(--dash-text-muted)] truncate">{voucher.user.email}</p>
              )}
            </div>

            <div className="p-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface)] space-y-1">
              <span className="text-[10px] font-medium text-[var(--dash-text-muted)] inline-flex items-center gap-1">
                <Coins size={11} className="text-[var(--dash-gold-text)]" />
                {voucher.reward.categoryLabel}
              </span>
              <p className="font-semibold text-[var(--dash-gold-text)]">{voucher.reward.name}</p>
              <p className="text-[11px] text-[var(--dash-text-muted)] dash-tabular">
                {voucher.reward.pointsCost} pts deducidos
                {voucher.reward.category === "discount" && voucher.reward.discountPercent
                  ? ` · ${voucher.reward.discountPercent}% OFF en cuenta`
                  : ""}
              </p>
            </div>
          </div>

          {voucher.reward.product && (
            <div className="px-3 py-2 rounded-xl border border-[var(--dash-cyan-border)] bg-[var(--dash-cyan-tint)] text-[var(--dash-cyan-text)] text-xs flex items-center gap-2">
              <Package size={14} className="shrink-0" />
              <span>
                Preparar en estación: <strong>{voucher.reward.product.name}</strong>
              </span>
            </div>
          )}

          {voucher.status === "pending" && (
            <div className="pt-3 border-t border-[var(--dash-border)] space-y-3">
              <div>
                <label className="block text-[11px] text-[var(--dash-text-secondary)] mb-1">
                  Asociar a comanda activa (opcional)
                </label>
                <select
                  value={selectedOrderId}
                  onChange={(e) => setSelectedOrderId(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs text-[var(--dash-text)]"
                >
                  <option value="">Sin comanda (entrega directa en barra)</option>
                  {activeOrders.map((o) => (
                    <option key={o._id} value={o._id}>
                      Comanda #{o._id?.slice(-4)} · Mesa{" "}
                      {typeof o.table === "object"
                        ? (o.table as { number?: number })?.number
                        : o.table || "S/M"}{" "}
                      (${o.total})
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[var(--dash-text-muted)] mt-1">
                  {voucher.reward.category === "discount" && voucher.reward.discountPercent
                    ? `Aplicará un descuento real de ${voucher.reward.discountPercent}% al total de la comanda.`
                    : `Añadirá el ítem CANJE: ${voucher.reward.name} en $0 a la comanda seleccionada.`}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  disabled={claiming || cancelling}
                  onClick={() => void handleClaim()}
                  className="flex-1 h-10 px-4 rounded-xl bg-[var(--dash-success)] text-[#09090b] text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  {claiming ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                  Confirmar entrega
                </button>

                {confirmCancel ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setConfirmCancel(false)}
                      className="h-10 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs"
                    >
                      Volver
                    </button>
                    <button
                      type="button"
                      disabled={cancelling}
                      onClick={() => void handleCancelVoucher()}
                      className="h-10 px-3 rounded-xl bg-[var(--dash-danger)] text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      {cancelling && <Loader2 size={13} className="animate-spin" />}
                      Reembolsar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={claiming || cancelling}
                    onClick={() => setConfirmCancel(true)}
                    className="h-10 px-4 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw size={13} />
                    Cancelar cupón
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
