import { Check, ChevronRight, Loader2, MessageSquare, Minus, Plus, ShoppingCart, Sparkles } from "lucide-react";
import type { Table } from "../../../tables/types/table";
import { formatNaturalTitle } from "../../utils/orderFormatters";

export interface DraftOrderItem {
  key: string;
  product?: string;
  menu?: string;
  name: string;
  quantity: number;
  price: number;
  baseUnitPrice?: number;
  promoType?: "PERCENT" | "FLAT" | "2X1" | "CUSTOM";
  promoName?: string;
  promoDiscountUnit?: number;
  type: "drink" | "food" | "menu";
  notes?: string;
  variantId?: string;
  variantName?: string;
  recipeId?: string;
}

interface OrderCartSidebarProps {
  items: DraftOrderItem[];
  tables: Table[];
  showTablePicker: boolean;
  selectedTableId: string;
  selectedTableNumber: number;
  onSelectTable: (table: Table) => void;
  onUpdateQty: (key: string, qty: number) => void;
  onUpdateNotes: (key: string, notes: string) => void;
  total: number;
  canSubmit: boolean;
  loading: boolean;
  error: string | null;
  onSubmit: (e: React.FormEvent) => void;
}

export default function OrderCartSidebar({
  items,
  tables,
  showTablePicker,
  selectedTableId,
  selectedTableNumber,
  onSelectTable,
  onUpdateQty,
  onUpdateNotes,
  total,
  canSubmit,
  loading,
  error,
  onSubmit,
}: OrderCartSidebarProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-[2] flex-col min-w-0 bg-[var(--dash-surface-subtle)]"
    >
      {/* Selector de mesa cuando OrderForm se abre sin mesa prefijada */}
      {showTablePicker && (
        <div className="border-b border-[var(--dash-border)] px-5 py-3.5">
          <p className="mb-2 text-xs font-semibold text-[var(--dash-text-secondary)]">
            Seleccionar mesa
          </p>
          <div className="max-h-36 space-y-1.5 overflow-y-auto dash-scrollbar">
            {tables.map((t) => {
              const active = selectedTableId === t._id;
              return (
                <button
                  key={t._id}
                  type="button"
                  onClick={() => onSelectTable(t)}
                  className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                      : "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
                  }`}
                >
                  <span>Mesa {String(t.number).padStart(2, "0")}</span>
                  {active && <Check className="h-3.5 w-3.5" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Mesa seleccionada */}
      {selectedTableId && (
        <div className="px-5 pt-4">
          <div className="flex items-center gap-3 rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] px-3.5 py-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--dash-gold)] text-sm font-bold text-[#09090B] dash-tabular">
              {String(selectedTableNumber).padStart(2, "0")}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-[var(--dash-gold-text)]">
                Mesa {String(selectedTableNumber).padStart(2, "0")}
              </p>
              <p className="text-[11px] text-[var(--dash-text-secondary)]">
                Comanda lista para enviar
              </p>
            </div>
            <Check className="h-4 w-4 text-[var(--dash-gold-text)] shrink-0" />
          </div>
        </div>
      )}

      {/* Encabezado del ticket */}
      <div className="flex items-center justify-between px-5 pt-4 pb-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--dash-text-secondary)]">
          <ShoppingCart className="h-3.5 w-3.5" />
          <span>Ticket actual</span>
        </span>
        {items.length > 0 && (
          <span className="rounded-md border border-[var(--dash-border)] bg-[var(--dash-surface)] px-2 py-0.5 text-xs font-semibold text-[var(--dash-text-secondary)] dash-tabular">
            {items.length} {items.length === 1 ? "ítem" : "ítems"}
          </span>
        )}
      </div>

      {/* Ítems del carrito */}
      <div className="flex-1 min-h-0 space-y-2 overflow-y-auto px-5 py-2 dash-scrollbar">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <ShoppingCart className="h-7 w-7 text-[var(--dash-text-muted)] opacity-50" />
            <p className="mt-2 text-xs text-[var(--dash-text-muted)]">
              Agrega productos de la carta para armar la comanda.
            </p>
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.key}
              className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface)] p-3 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--dash-text)] leading-snug">
                    {formatNaturalTitle(item.name)}
                  </p>
                  {item.variantName && (
                    <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[var(--dash-accent-text)]">
                      <Sparkles className="h-3 w-3" />
                      {item.variantName}
                    </span>
                  )}
                  {item.price > 0 && (
                    <p className="mt-0.5 text-xs text-[var(--dash-text-muted)] dash-tabular">
                      ${item.price.toLocaleString("es-AR")} c/u
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Disminuir ${item.name}`}
                    onClick={() => onUpdateQty(item.key, item.quantity - 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-danger-text)]"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-6 text-center text-sm font-bold text-[var(--dash-text)] dash-tabular">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    aria-label={`Aumentar ${item.name}`}
                    onClick={() => onUpdateQty(item.key, item.quantity + 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-success-text)]"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <MessageSquare className="h-3.5 w-3.5 shrink-0 text-[var(--dash-text-muted)]" />
                <input
                  type="text"
                  value={item.notes ?? ""}
                  onChange={(e) => onUpdateNotes(item.key, e.target.value)}
                  placeholder="Nota o modificación..."
                  className="h-8 flex-1 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-2.5 text-xs text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:border-[var(--dash-accent)] focus:outline-none"
                />
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-[var(--dash-border)] p-5 space-y-3">
        {error && (
          <div className="rounded-lg border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] px-3 py-2 text-xs text-[var(--dash-danger-text)]">
            {error}
          </div>
        )}

        {(() => {
          const promoSavings = items.reduce((sum, i) => {
            if (i.promoType === "2X1" && i.quantity >= 2) {
              return sum + Math.floor(i.quantity / 2) * i.price;
            }
            return sum + (i.promoDiscountUnit || 0) * i.quantity;
          }, 0);
          const twoForOneSavings = items.reduce(
            (sum, i) =>
              i.promoType === "2X1" && i.quantity >= 2
                ? sum + Math.floor(i.quantity / 2) * i.price
                : sum,
            0
          );
          const netTotal = Math.max(0, total - twoForOneSavings);
          return (
            <div className="space-y-1.5">
              {promoSavings > 0 && (
                <div className="flex items-center justify-between text-xs text-[var(--dash-success-text)]">
                  <span>Ahorro por promociones</span>
                  <span className="font-semibold dash-tabular">
                    -${promoSavings.toLocaleString("es-AR", { maximumFractionDigits: 2 })}
                  </span>
                </div>
              )}
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-xs text-[var(--dash-text-muted)]">Total estimado</p>
                  <p className="text-2xl font-bold text-[var(--dash-text)] dash-tabular">
                    ${netTotal.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
                <p className="text-xs text-[var(--dash-text-muted)] dash-tabular">
                  {items.length} {items.length === 1 ? "ítem" : "ítems"}
                </p>
              </div>
            </div>
          );
        })()}

        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--dash-accent)] hover:bg-[var(--dash-accent-hover)] text-[var(--dash-on-accent)] text-sm font-semibold transition-colors disabled:opacity-45"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Enviando comanda...</span>
            </>
          ) : (
            <>
              <span>Confirmar comanda</span>
              <ChevronRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
