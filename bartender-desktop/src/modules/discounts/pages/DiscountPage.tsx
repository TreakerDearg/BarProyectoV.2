import { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertCircle, CheckCircle2, Percent, ShieldAlert, TrendingDown, X } from "lucide-react";
import { useDiscount } from "../hooks/useDiscount";
import { discountService } from "../services/discountService";
import { formatCurrency } from "../utils/discountFormatters";
import { useSalonUiStore } from "../../../store/salonUiStore";
import { useAuthStore } from "../../../store/authStore";
import { socketService } from "../../../services/socket";
import type {
  DailyLimitInfo,
  Order,
  PendingDiscountRecord,
  SelectedItem,
} from "../types/discounts";
import ManualOrderList from "../components/manual/ManualOrderList";
import ManualOrderItems from "../components/manual/ManualOrderItems";
import ManualDiscountCalculator from "../components/manual/ManualDiscountCalculator";
import ManualDiscountSummary from "../components/manual/ManualDiscountSummary";
import PendingApprovalsModal from "../components/manual/PendingApprovalsModal";

interface DiscountPageProps {
  onPendingCountChange?: (count: number) => void;
  externalApprovalsOpen?: boolean;
  onCloseExternalApprovals?: () => void;
}

export default function DiscountPage({
  onPendingCountChange,
  externalApprovalsOpen = false,
  onCloseExternalApprovals,
}: DiscountPageProps) {
  const { mode: salonMode } = useSalonUiStore();
  const user = useAuthStore((s) => s.user);
  const isAdminOrManager = user?.role === "admin" || user?.role === "manager";

  const [searchParams] = useSearchParams();
  const initialOrderIdParam = searchParams.get("orderId");

  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(initialOrderIdParam);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [busyApply, setBusyApply] = useState(false);
  const [removingDiscountId, setRemovingDiscountId] = useState<string | null>(null);
  const [busyApprovalId, setBusyApprovalId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"todas" | "activas" | "servidas">("todas");
  const [stats, setStats] = useState({ todayTotal: 0, averagePercent: 0, appliedCount: 0 });
  const [dailyLimit, setDailyLimit] = useState<DailyLimitInfo | null>(null);
  const [pendingApprovals, setPendingApprovals] = useState<PendingDiscountRecord[]>([]);
  const [localApprovalsOpen, setLocalApprovalsOpen] = useState(false);

  const selectedOrder = useMemo(
    () => orders.find((o) => o._id === selectedOrderId) ?? orders[0] ?? null,
    [orders, selectedOrderId]
  );

  const items: SelectedItem[] = useMemo(() => {
    if (!selectedOrder) return [];
    const selectedSet = new Set(selectedItemIds);
    return (selectedOrder.items || []).map((item) => ({
      ...item,
      selected: selectedSet.has(item._id),
    }));
  }, [selectedOrder, selectedItemIds]);

  const orderSubtotal = useMemo(() => {
    if (!selectedOrder) return 0;
    if (selectedOrder.subtotal && selectedOrder.subtotal > 0) return selectedOrder.subtotal;
    return (selectedOrder.items || []).reduce(
      (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
      0
    );
  }, [selectedOrder]);

  const existingDiscountsTotal = Number(selectedOrder?.discountTotal || 0);
  const orderCurrentTotal = Number(
    selectedOrder?.total ?? Math.max(0, orderSubtotal - existingDiscountsTotal)
  );

  const discount = useDiscount({
    items,
    orderSubtotal,
    orderCurrentTotal,
  });

  const loadData = useCallback(async () => {
    try {
      setLoadingOrders(true);
      const [activeOrders, todayStats, limitInfo, pendingList] = await Promise.all([
        discountService.getActiveOrders(),
        discountService.getTodayStats().catch(() => ({
          todayTotal: 0,
          averagePercent: 0,
          appliedCount: 0,
        })),
        discountService.getDailyLimitRemaining().catch(() => null),
        isAdminOrManager
          ? discountService.getPendingApprovals().catch(() => [])
          : Promise.resolve([]),
      ]);
      setOrders(activeOrders);
      setSelectedOrderId((curr) =>
        curr && activeOrders.some((o) => o._id === curr)
          ? curr
          : activeOrders[0]?._id ?? null
      );
      setStats(todayStats);
      setDailyLimit(limitInfo);
      setPendingApprovals(pendingList);
      onPendingCountChange?.(pendingList.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error cargando órdenes");
    } finally {
      setLoadingOrders(false);
    }
  }, [isAdminOrManager, onPendingCountChange]);

  useEffect(() => {
    loadData();
    const socket = socketService.connect();
    const refresh = () => loadData();
    socket?.on("order:created", refresh);
    socket?.on("order:update", refresh);
    socket?.on("discount:applied", refresh);
    socket?.on("discount:pending", refresh);
    socket?.on("discount:approved", refresh);
    return () => {
      socket?.off("order:created", refresh);
      socket?.off("order:update", refresh);
      socket?.off("discount:applied", refresh);
      socket?.off("discount:pending", refresh);
      socket?.off("discount:approved", refresh);
    };
  }, [loadData]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      const matchSearch =
        !q ||
        (order.tableLabel || "").toLowerCase().includes(q) ||
        order._id.toLowerCase().includes(q) ||
        order.items?.some((i) => i.name.toLowerCase().includes(q));

      const matchStatus =
        statusFilter === "todas" ||
        (statusFilter === "activas" && order.status !== "completed") ||
        (statusFilter === "servidas" && order.status === "completed");

      return matchSearch && matchStatus;
    });
  }, [orders, search, statusFilter]);

  const handleSelectOrder = (order: Order) => {
    setSelectedOrderId(order._id);
    setSelectedItemIds([]);
    discount.reset();
    setError(null);
    setFeedback(null);
  };

  const handleToggleItem = (itemId: string) => {
    setSelectedItemIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  const handleToggleAll = () => {
    if (!selectedOrder) return;
    if (selectedItemIds.length === selectedOrder.items.length) {
      setSelectedItemIds([]);
    } else {
      setSelectedItemIds(selectedOrder.items.map((i) => i._id));
    }
  };

  const handleApply = async () => {
    if (!selectedOrder || !discount.isValid) {
      setError(discount.errors[0] || "Revisa los datos del descuento");
      return;
    }
    try {
      setBusyApply(true);
      setError(null);
      setFeedback(null);
      await discountService.applyDiscount(discount.buildPayload(selectedOrder._id));
      setFeedback("Descuento aplicado correctamente.");
      discount.reset();
      setSelectedItemIds([]);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo aplicar el descuento");
    } finally {
      setBusyApply(false);
    }
  };

  const handleRemoveDiscount = async (discountId: string) => {
    if (!selectedOrder) return;
    try {
      setRemovingDiscountId(discountId);
      setError(null);
      await discountService.removeOrderDiscount(selectedOrder._id, discountId);
      setFeedback("Descuento revertido.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo quitar el descuento");
    } finally {
      setRemovingDiscountId(null);
    }
  };

  const handleApprovePending = async (item: PendingDiscountRecord) => {
    try {
      setBusyApprovalId(item._id);
      await discountService.approvePending(item);
      setFeedback("Descuento autorizado y aplicado a la comanda.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo aprobar el descuento");
    } finally {
      setBusyApprovalId(null);
    }
  };

  const handleRejectPending = async (id: string) => {
    try {
      setBusyApprovalId(id);
      await discountService.rejectPending(id);
      setFeedback("Solicitud de descuento rechazada.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo rechazar el descuento");
    } finally {
      setBusyApprovalId(null);
    }
  };

  const finalOrderTotal = Math.max(
    0,
    Math.round((orderCurrentTotal - discount.discountAmount) * 100) / 100
  );

  const approvalsModalOpen = localApprovalsOpen || externalApprovalsOpen;

  return (
    <div className="space-y-4">
      {/* KPIs opcionales en modo Métricas */}
      {salonMode === "metricas" && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="dash-panel p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-[var(--dash-text-muted)]">Descontado hoy</p>
              <p className="mt-1 text-xl font-bold text-[var(--dash-text)] dash-tabular">
                {formatCurrency(stats.todayTotal)}
              </p>
            </div>
            <TrendingDown size={18} className="text-[var(--dash-gold-text)]" />
          </div>

          <div className="dash-panel p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-[var(--dash-text-muted)]">Descuentos hoy</p>
              <p className="mt-1 text-xl font-bold text-[var(--dash-text)] dash-tabular">
                {stats.appliedCount}
              </p>
            </div>
            <Percent size={18} className="text-[var(--dash-success-text)]" />
          </div>

          <div className="dash-panel p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-[var(--dash-text-muted)]">Pendientes de aprobación</p>
              <p className="mt-1 text-xl font-bold text-[var(--dash-text)] dash-tabular">
                {pendingApprovals.length}
              </p>
            </div>
            {pendingApprovals.length > 0 && isAdminOrManager ? (
              <button
                type="button"
                onClick={() => setLocalApprovalsOpen(true)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)]"
              >
                Revisar
              </button>
            ) : (
              <ShieldAlert size={18} className="text-[var(--dash-text-muted)]" />
            )}
          </div>
        </div>
      )}

      {/* Feedback / Alertas */}
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-xs font-medium text-[var(--dash-danger-text)]"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle size={14} />
            {error}
          </span>
          <button type="button" onClick={() => setError(null)} aria-label="Cerrar error">
            <X size={14} />
          </button>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-xs font-medium text-[var(--dash-success-text)]"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 size={14} />
            {feedback}
          </span>
          <button type="button" onClick={() => setFeedback(null)} aria-label="Cerrar aviso">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Workspace 3 columnas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-3">
          <ManualOrderList
            orders={filteredOrders}
            selectedOrderId={selectedOrder?._id ?? null}
            onSelectOrder={handleSelectOrder}
            search={search}
            onSearchChange={setSearch}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            loading={loadingOrders}
          />
        </div>

        <div className="lg:col-span-5 space-y-4">
          {selectedOrder ? (
            <>
              <ManualOrderItems
                order={selectedOrder}
                items={items}
                scope={discount.scope}
                onScopeChange={(s) => {
                  discount.setScope(s);
                  if (s === "order") setSelectedItemIds([]);
                }}
                onToggleItem={handleToggleItem}
                onToggleAll={handleToggleAll}
                canRemoveDiscount={isAdminOrManager}
                removingDiscountId={removingDiscountId}
                onRemoveDiscount={handleRemoveDiscount}
              />

              <ManualDiscountCalculator
                type={discount.type}
                valueInput={discount.valueInput}
                onTypeChange={discount.setType}
                onValueChange={discount.setValue}
                onAppendNumber={discount.appendNumber}
                onRemoveLast={discount.removeLast}
                onReset={discount.reset}
              />
            </>
          ) : (
            <div className="dash-panel p-10 text-center text-xs text-[var(--dash-text-muted)]">
              No hay órdenes abiertas en este momento para aplicar descuentos.
            </div>
          )}
        </div>

        <div className="lg:col-span-4">
          <ManualDiscountSummary
            orderSubtotal={orderSubtotal}
            existingDiscountsTotal={existingDiscountsTotal}
            targetSubtotal={discount.subtotal}
            discountAmount={discount.discountAmount}
            finalOrderTotal={finalOrderTotal}
            reason={discount.reason}
            onReasonChange={discount.setReason}
            note={discount.note}
            onNoteChange={discount.setNote}
            isValid={Boolean(selectedOrder) && discount.isValid}
            validationMessage={
              selectedOrder && discount.value > 0 && !discount.isValid
                ? discount.errors[0]
                : undefined
            }
            busy={busyApply}
            onApply={handleApply}
            showMetrics={salonMode === "metricas"}
            dailyLimit={dailyLimit}
          />
        </div>
      </div>

      <PendingApprovalsModal
        isOpen={approvalsModalOpen}
        approvals={pendingApprovals}
        busyId={busyApprovalId}
        onClose={() => {
          setLocalApprovalsOpen(false);
          onCloseExternalApprovals?.();
        }}
        onApprove={handleApprovePending}
        onReject={handleRejectPending}
      />
    </div>
  );
}
