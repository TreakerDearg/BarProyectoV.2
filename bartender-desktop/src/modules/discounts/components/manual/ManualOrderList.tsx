import { Search, Receipt } from "lucide-react";
import type { Order } from "../../types/discounts";
import {
  formatCurrency,
  formatShortOrderCode,
  getOrderStatusLabel,
  getOrderTableDisplay,
} from "../../utils/discountFormatters";

interface ManualOrderListProps {
  orders: Order[];
  selectedOrderId: string | null;
  onSelectOrder: (order: Order) => void;
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: "todas" | "activas" | "servidas";
  onStatusFilterChange: (value: "todas" | "activas" | "servidas") => void;
  loading: boolean;
}

export default function ManualOrderList({
  orders,
  selectedOrderId,
  onSelectOrder,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  loading,
}: ManualOrderListProps) {
  return (
    <section className="dash-panel p-4 flex flex-col gap-3 h-full">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--dash-text)]">
          <Receipt size={14} className="text-[var(--dash-gold-text)]" />
          Órdenes abiertas
        </span>
        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] dash-tabular">
          {orders.length}
        </span>
      </div>

      {/* Búsqueda */}
      <div className="relative">
        <Search
          size={14}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)]"
        />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar mesa o producto..."
          className="w-full h-9 pl-8 pr-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:outline-none focus:border-[var(--dash-gold-border)]"
        />
      </div>

      {/* Filtro rápido de estado */}
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-1">
        {(
          [
            { id: "todas", label: "Todas" },
            { id: "activas", label: "En curso" },
            { id: "servidas", label: "Servidas" },
          ] as const
        ).map((tab) => {
          const active = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onStatusFilterChange(tab.id)}
              className={`py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
                active
                  ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                  : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Lista */}
      <div className="space-y-2 max-h-[480px] overflow-y-auto dash-scrollbar pr-0.5">
        {loading && orders.length === 0 ? (
          Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-16 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] animate-pulse"
            />
          ))
        ) : orders.length === 0 ? (
          <div className="py-10 text-center text-xs text-[var(--dash-text-muted)]">
            No hay órdenes abiertas que coincidan.
          </div>
        ) : (
          orders.map((order) => {
            const active = selectedOrderId === order._id;
            const hasDiscount = Number(order.discountTotal || 0) > 0;
            const itemCount = order.items?.reduce((s, i) => s + Number(i.quantity || 0), 0) ?? 0;

            return (
              <button
                key={order._id}
                type="button"
                onClick={() => onSelectOrder(order)}
                className={`w-full rounded-xl border p-3 text-left transition-colors ${
                  active
                    ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)]"
                    : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] hover:border-[var(--dash-border-strong)]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-semibold truncate ${
                        active ? "text-[var(--dash-gold-text)]" : "text-[var(--dash-text)]"
                      }`}
                    >
                      {getOrderTableDisplay(order)} · {formatShortOrderCode(order._id)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--dash-text-muted)] dash-tabular">
                      {itemCount} {itemCount === 1 ? "ítem" : "ítems"} · {getOrderStatusLabel(order.status)}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-[var(--dash-text)] dash-tabular">
                      {formatCurrency(order.total)}
                    </p>
                    {hasDiscount && (
                      <p className="text-[10px] font-semibold text-[var(--dash-success-text)] dash-tabular">
                        -{formatCurrency(order.discountTotal || 0)}
                      </p>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}
