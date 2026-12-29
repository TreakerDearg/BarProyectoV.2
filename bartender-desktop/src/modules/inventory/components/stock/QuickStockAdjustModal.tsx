import { useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ClipboardCheck,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import type { InventoryItem } from "../../types/inventory";
import type { StockAdjustType } from "../../services/inventoryService";
import { formatInventoryQty } from "../../utils/inventoryHelpers";

interface QuickStockAdjustModalProps {
  item: InventoryItem | null;
  onClose: () => void;
  onSubmit: (
    id: string,
    amount: number,
    type: StockAdjustType,
    reason: string
  ) => Promise<void>;
}

const ADJUST_MODES: {
  id: StockAdjustType;
  label: string;
  desc: string;
  icon: typeof ArrowUp;
}[] = [
  { id: "add", label: "Entrada (+)", desc: "Compra o reposición", icon: ArrowUp },
  { id: "subtract", label: "Salida (-)", desc: "Consumo manual", icon: ArrowDown },
  { id: "waste", label: "Merma", desc: "Rotura o vencimiento", icon: Trash2 },
  {
    id: "adjustment",
    label: "Conteo físico",
    desc: "Fijar stock exacto",
    icon: ClipboardCheck,
  },
];

export default function QuickStockAdjustModal({
  item,
  onClose,
  onSubmit,
}: QuickStockAdjustModalProps) {
  const [type, setType] = useState<StockAdjustType>("add");
  const [amountStr, setAmountStr] = useState<string>("");
  const [reason, setReason] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!item || !item._id) return null;

  const currentStock = Number(item.stock ?? 0);
  const parsed = Number(amountStr);
  const validNum = amountStr !== "" && Number.isFinite(parsed) && parsed >= 0;

  let projected = currentStock;
  if (validNum) {
    if (type === "add") projected = currentStock + parsed;
    else if (type === "subtract" || type === "waste")
      projected = currentStock - parsed;
    else projected = parsed;
  }

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validNum) {
      setError("Ingresa una cantidad válida.");
      return;
    }
    if (type !== "adjustment" && parsed <= 0) {
      setError("La cantidad debe ser mayor a 0.");
      return;
    }
    if (projected < 0) {
      setError("El stock resultante no puede ser negativo.");
      return;
    }

    setSaving(true);
    try {
      await onSubmit(item._id!, parsed, type, reason.trim());
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo ajustar el stock"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[1px]">
      <form
        onSubmit={handleConfirm}
        className="dash-panel w-full max-w-md overflow-hidden shadow-2xl"
      >
        <div className="p-4 border-b border-[var(--dash-border)] flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[var(--dash-text)] truncate">
              Ajustar stock: {item.name}
            </h2>
            <p className="text-xs text-[var(--dash-text-muted)] dash-tabular mt-0.5">
              Stock actual: {formatInventoryQty(currentStock, item.unit)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
          >
            <X size={15} />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* Tipo de movimiento */}
          <div className="grid grid-cols-2 gap-2">
            {ADJUST_MODES.map((m) => {
              const Icon = m.icon;
              const active = type === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setType(m.id)}
                  className={`p-2.5 rounded-xl border text-left transition-colors ${
                    active
                      ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                      : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    <Icon size={13} />
                    <span>{m.label}</span>
                  </div>
                  <p className="text-[10px] opacity-80 mt-0.5">{m.desc}</p>
                </button>
              );
            })}
          </div>

          {/* Cantidad */}
          <div>
            <label
              htmlFor="quick-adjust-amount"
              className="text-xs font-medium text-[var(--dash-text-secondary)] block mb-1.5"
            >
              {type === "adjustment"
                ? `Nuevo stock real (${item.unit})`
                : `Cantidad (${item.unit})`}
            </label>
            <input
              id="quick-adjust-amount"
              type="number"
              min={0}
              step="any"
              autoFocus
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              placeholder={type === "adjustment" ? String(currentStock) : "0"}
              className="w-full h-10 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-sm font-semibold text-[var(--dash-text)] dash-tabular focus:outline-none focus:border-[var(--dash-gold-border)]"
            />
          </div>

          {/* Vista previa */}
          <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 flex items-center justify-between text-xs">
            <span className="text-[var(--dash-text-muted)]">Stock resultante</span>
            <span
              className={`font-bold dash-tabular ${
                projected < 0
                  ? "text-[var(--dash-danger-text)]"
                  : projected <= Number(item.minStock ?? 0)
                    ? "text-[var(--dash-gold-text)]"
                    : "text-[var(--dash-success-text)]"
              }`}
            >
              {formatInventoryQty(projected, item.unit)}
            </span>
          </div>

          {/* Motivo */}
          <div>
            <label
              htmlFor="quick-adjust-reason"
              className="text-xs font-medium text-[var(--dash-text-secondary)] block mb-1.5"
            >
              Motivo (opcional)
            </label>
            <input
              id="quick-adjust-reason"
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ej: Compra semanal, botella rota, cierre de turno..."
              className="w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:outline-none focus:border-[var(--dash-gold-border)]"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-xs text-[var(--dash-danger-text)]"
            >
              <AlertCircle size={13} />
              {error}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-[var(--dash-border)] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90 disabled:opacity-60"
          >
            {saving && <Loader2 size={13} className="animate-spin" />}
            Guardar movimiento
          </button>
        </div>
      </form>
    </div>
  );
}
