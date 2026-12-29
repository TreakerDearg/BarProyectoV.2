import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  addTableTag,
  applyDiscountToOrder,
  closeTable,
  createSessionCheckout,
  createTable,
  deleteTable,
  generateReceipt,
  getTablePayments,
  getTables,
  getPaymentErrorMessage,
  openTable,
  PaymentServiceError,
  removeTableTag,
  updateTable,
  updateTableLayout,
  type PaymentMethodId,
  type SessionCheckoutResult,
} from "../services/tableService";
import type { TableDiscountSubmission } from "../components/modals/DiscountModal";
import { updateReservationStatus } from "../../reservations/services/reservationService";
import { connectSalonSockets, getMainSocket } from "../../../services/socket";
import { useTablesUiStore } from "../../../store/tablesUiStore";
import type {
  Table,
  TableHistoryPayment,
  TableReceipt,
  TableStatus,
  TableTag,
} from "../types/table";
import { getReservationInfo, getTableFinancials } from "../utils/tableFormatters";

export type LocationFilter = "all" | "indoor" | "outdoor" | "bar";
export type StatusFilter = "all" | TableStatus;
export type TablesDensity = "essential" | "metrics";

interface PaymentSubmissionData {
  amountPaid?: number;
  notes?: string;
  totalSplits?: number;
  cardDetails?: {
    lastFour: string;
    cardType: "visa" | "mastercard" | "amex" | "other";
  };
}

export function useTablesWorkspace() {
  const [tables, setTables] = useState<Table[]>([]);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [locationFilter, setLocationFilter] = useState<LocationFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [isEditLayoutMode, setIsEditLayoutMode] = useState(false);

  // Modales
  const [formTargetTable, setFormTargetTable] = useState<Table | null | undefined>(undefined);
  const [isOrderOpen, setIsOrderOpen] = useState(false);
  const [isPaymentHistoryOpen, setIsPaymentHistoryOpen] = useState(false);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [isAnalyticsOpen, setIsAnalyticsOpen] = useState(false);
  const [isPaymentSelectorOpen, setIsPaymentSelectorOpen] = useState(false);
  const [payments, setPayments] = useState<TableHistoryPayment[]>([]);
  const [selectedReceipt, setSelectedReceipt] = useState<TableReceipt | null>(null);
  const [sessionBalanceDue, setSessionBalanceDue] = useState(0);

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { mode, setMode, view, setView } = useTablesUiStore();

  const density: TablesDensity = mode === "advanced" ? "metrics" : "essential";
  const setDensity = useCallback(
    (next: TablesDensity) => setMode(next === "metrics" ? "advanced" : "standard"),
    [setMode]
  );

  const selectedTable = useMemo(
    () => tables.find((t) => t._id === selectedTableId) || null,
    [tables, selectedTableId]
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 5500);
  }, []);

  const fetchTables = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const data = await getTables();
      setTables(Array.isArray(data) ? data : []);
    } catch {
      setError("No se pudieron sincronizar las mesas");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTables();
  }, [fetchTables]);

  useEffect(() => {
    const token = localStorage.getItem("token") || undefined;
    connectSalonSockets(token);
    const socket = getMainSocket();
    if (!socket) return;

    const handleUpdate = (payload: Table | { table?: Table }) => {
      const updated = (payload as { table?: Table }).table ?? (payload as Table);
      const tableId = updated?._id ?? (updated as Table & { id?: string })?.id;
      if (!tableId) return;
      const normalized = { ...updated, _id: tableId };
      setTables((prev) => prev.map((t) => (t._id === tableId ? normalized : t)));
    };

    const handleCreated = (t: Table) => {
      if (!t?._id) return;
      setTables((prev) => (prev.some((x) => x._id === t._id) ? prev : [...prev, t]));
    };

    const handleDeleted = (payload: string | { tableId?: string; _id?: string }) => {
      const id = typeof payload === "string" ? payload : payload?.tableId ?? payload?._id;
      if (!id) return;
      setTables((prev) => prev.filter((t) => t._id !== id));
      setSelectedTableId((curr) => (curr === id ? null : curr));
    };

    const handleReload = () => fetchTables(true);

    socket.on("table:update", handleUpdate);
    socket.on("table:created", handleCreated);
    socket.on("table:deleted", handleDeleted);
    socket.on("table:closed", handleReload);
    socket.on("payment:completed", handleReload);

    return () => {
      socket.off("table:update", handleUpdate);
      socket.off("table:created", handleCreated);
      socket.off("table:deleted", handleDeleted);
      socket.off("table:closed", handleReload);
      socket.off("payment:completed", handleReload);
    };
  }, [fetchTables]);

  useEffect(() => {
    const tableId = searchParams.get("table");
    if (!tableId || tables.length === 0) return;
    const found = tables.find((x) => x._id === tableId);
    if (found) {
      setSelectedTableId(found._id);
      if (searchParams.get("order") === "1") {
        setIsOrderOpen(true);
      }
    }
  }, [searchParams, tables]);

  const stats = useMemo(() => {
    const total = tables.length;
    const available = tables.filter((t) => t.status === "available").length;
    const occupied = tables.filter((t) => t.status === "occupied").length;
    const reserved = tables.filter((t) => t.status === "reserved").length;
    const maintenance = tables.filter((t) => t.status === "maintenance").length;
    const totalCapacity = tables.reduce((s, t) => s + (t.capacity || 0), 0);
    const occupiedCapacity = tables
      .filter((t) => t.status === "occupied")
      .reduce((s, t) => s + (t.capacity || 0), 0);
    const totalRevenue = tables.reduce(
      (s, t) => s + getTableFinancials(t).totalAmount,
      0
    );

    const byZone = (["indoor", "outdoor", "bar"] as const).map((zone) => {
      const zoneTables = tables.filter((t) => t.location === zone);
      return {
        zone,
        total: zoneTables.length,
        occupied: zoneTables.filter((t) => t.status === "occupied").length,
        available: zoneTables.filter((t) => t.status === "available").length,
        reserved: zoneTables.filter((t) => t.status === "reserved").length,
      };
    });

    const readyToClose = tables.filter((t) => {
      if (t.status !== "occupied") return false;
      const fin = getTableFinancials(t);
      return fin.totalAmount > 0 && fin.balanceDue <= 0.01;
    });

    const waitingFirstOrder = tables.filter(
      (t) => t.status === "occupied" && getTableFinancials(t).totalAmount === 0
    );

    return {
      total,
      available,
      occupied,
      reserved,
      maintenance,
      totalCapacity,
      occupiedCapacity,
      totalRevenue,
      byZone,
      readyToClose,
      waitingFirstOrder,
    };
  }, [tables]);

  const filteredTables = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tables.filter((t) => {
      if (locationFilter !== "all" && t.location !== locationFilter) return false;
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (q) {
        const resInfo = getReservationInfo(t);
        const matchNumber = String(t.number).includes(q) || `mesa ${t.number}`.includes(q);
        const matchPin = (t.tableCode || "").toLowerCase().includes(q);
        const matchGuest = (resInfo.customerName || "").toLowerCase().includes(q);
        const matchNotes = (t.notes || "").toLowerCase().includes(q);
        if (!matchNumber && !matchPin && !matchGuest && !matchNotes) return false;
      }
      return true;
    });
  }, [tables, locationFilter, statusFilter, search]);

  const seatTableReservation = useCallback(
    async (table: Table) => {
      const resInfo = getReservationInfo(table);
      const resId = resInfo.id;
      if (!resId) {
        setError("Esta mesa no tiene una reserva vinculada");
        return;
      }
      setBusyAction(`seat:${table._id}`);
      setError(null);
      try {
        await updateReservationStatus(resId, "seated");
        await fetchTables(true);
        setSelectedTableId(table._id);
        setIsOrderOpen(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo sentar la reserva");
      } finally {
        setBusyAction(null);
      }
    },
    [fetchTables]
  );

  const handleOpenTable = useCallback(
    async (id: string) => {
      const table = tables.find((t) => t._id === id);
      if (!table) {
        setError("Mesa no encontrada");
        return;
      }
      if (table.status === "occupied") {
        setError("Esta mesa ya tiene una sesión abierta");
        return;
      }
      if (table.status === "maintenance") {
        setError("La mesa está en limpieza en este momento");
        return;
      }
      if (table.status === "reserved") {
        return seatTableReservation(table);
      }

      setBusyAction(`open:${id}`);
      setError(null);
      try {
        const updated = await openTable(id);
        setTables((prev) => prev.map((t) => (t._id === id ? updated : t)));
        setSelectedTableId(id);
        setIsOrderOpen(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo abrir la mesa");
      } finally {
        setBusyAction(null);
      }
    },
    [tables, seatTableReservation]
  );

  const handleCloseTable = useCallback(
    async (id: string) => {
      setBusyAction(`close:${id}`);
      setError(null);
      try {
        await closeTable(id, { goToMaintenance: true, maintenanceMinutes: 5 });
        await fetchTables(true);
        showToast("Mesa cerrada y pasada a limpieza (5 min).");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error al cerrar la mesa");
      } finally {
        setBusyAction(null);
      }
    },
    [fetchTables, showToast]
  );

  const handleReleaseMaintenance = useCallback(
    async (id: string) => {
      setBusyAction(`release:${id}`);
      setError(null);
      try {
        await closeTable(id, { goToMaintenance: false });
        await fetchTables(true);
        showToast("Mesa liberada y disponible.");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error al liberar la mesa");
      } finally {
        setBusyAction(null);
      }
    },
    [fetchTables, showToast]
  );

  const handleSaveTable = useCallback(
    async (tableData: Table) => {
      if (!tableData.number || tableData.number <= 0) {
        setError("El número de mesa es obligatorio");
        return;
      }
      if (!tableData.capacity || tableData.capacity <= 0) {
        setError("La capacidad es obligatoria");
        return;
      }
      if (!tableData._id && tables.some((t) => t.number === tableData.number)) {
        setError(`La Mesa #${tableData.number} ya existe`);
        return;
      }

      setBusyAction("save-table");
      setError(null);
      try {
        if (tableData._id) await updateTable(tableData._id, tableData);
        else await createTable(tableData);
        setFormTargetTable(undefined);
        await fetchTables(true);
        showToast(tableData._id ? "Mesa actualizada." : `Mesa #${tableData.number} creada.`);
      } catch {
        setError("No se pudo guardar la mesa");
      } finally {
        setBusyAction(null);
      }
    },
    [tables, fetchTables, showToast]
  );

  const handleDeleteTable = useCallback(
    async (id: string) => {
      const table = tables.find((t) => t._id === id);
      if (!table) return;
      if (table.status === "occupied") {
        setError("Cierra la mesa antes de eliminarla");
        return;
      }
      if (table.status === "reserved") {
        setError("Cancela o sienta la reserva antes de eliminarla");
        return;
      }
      setBusyAction(`delete:${id}`);
      setError(null);
      try {
        await deleteTable(id);
        setSelectedTableId((curr) => (curr === id ? null : curr));
        await fetchTables(true);
        showToast(`Mesa #${table.number} eliminada.`);
      } catch {
        setError("No se pudo eliminar la mesa");
      } finally {
        setBusyAction(null);
      }
    },
    [tables, fetchTables, showToast]
  );

  const handleLayoutChange = useCallback(async (id: string, x: number, y: number) => {
    setTables((prev) => prev.map((t) => (t._id === id ? { ...t, x, y } : t)));
    try {
      await updateTableLayout(id, { x, y });
    } catch {
      setError("No se pudo guardar la ubicación en el plano");
    }
  }, []);

  const handleAddTag = useCallback(
    async (tableId: string, tag: TableTag) => {
      setBusyAction(`tag:${tableId}`);
      setError(null);
      try {
        const updated = await addTableTag(tableId, tag);
        setTables((prev) => prev.map((t) => (t._id === tableId ? { ...t, tags: updated.tags } : t)));
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo agregar la etiqueta");
      } finally {
        setBusyAction(null);
      }
    },
    []
  );

  const handleRemoveTag = useCallback(async (tableId: string, label: string) => {
    setBusyAction(`tag:${tableId}`);
    setError(null);
    try {
      const updated = await removeTableTag(tableId, label);
      setTables((prev) => prev.map((t) => (t._id === tableId ? { ...t, tags: updated.tags } : t)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo quitar la etiqueta");
    } finally {
      setBusyAction(null);
    }
  }, []);

  const handleOpenPaymentHistory = useCallback(async () => {
    if (!selectedTable) return;
    setError(null);
    try {
      const data = await getTablePayments(
        selectedTable._id,
        selectedTable.currentSessionId || undefined
      );
      const list: TableHistoryPayment[] = (data || []).map((payment) => ({
        _id: payment._id,
        amount: payment.amount,
        method: payment.method,
        status: payment.status,
        createdAt: String(payment.createdAt),
        processedBy: { name: "Sistema", role: "staff" },
        receipt: payment.receipt?.receiptNumber
          ? { receiptNumber: payment.receipt.receiptNumber }
          : undefined,
      }));
      setPayments(list);
      setIsPaymentHistoryOpen(true);
    } catch {
      setError("No se pudo cargar el historial de cobros");
    }
  }, [selectedTable]);

  const handleViewReceipt = useCallback(async (paymentId: string) => {
    try {
      const receipt = await generateReceipt(paymentId);
      if (!receipt || typeof receipt !== "object") throw new Error("Recibo inválido");
      setSelectedReceipt(receipt as TableReceipt);
      setIsReceiptModalOpen(true);
    } catch {
      setError("No se pudo generar el recibo");
    }
  }, []);

  const handleStartOrder = useCallback(async () => {
    if (!selectedTable) return;
    if (selectedTable.status === "occupied" && !selectedTable.currentSessionId) {
      setBusyAction(`open:${selectedTable._id}`);
      setError(null);
      try {
        const recovered = await openTable(selectedTable._id);
        setTables((prev) =>
          prev.map((t) => (t._id === selectedTable._id ? recovered : t))
        );
        setIsOrderOpen(true);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "No se pudo iniciar sesión en la mesa"
        );
      } finally {
        setBusyAction(null);
      }
      return;
    }
    setIsOrderOpen(true);
  }, [selectedTable]);

  const handleOpenCheckout = useCallback(async () => {
    if (!selectedTable) return;
    const openOrders =
      selectedTable.orders?.filter((o) => o.sessionStatus === "open") || [];
    if (!openOrders.length) {
      setError("No hay pedidos abiertos para cobrar");
      return;
    }
    if (openOrders.some((o) => o.status === "pending" || o.status === "in-progress")) {
      setError("Todavía hay pedidos en preparación. Espera a que se sirvan antes de cobrar.");
      return;
    }
    if (!selectedTable.currentSessionId) {
      setError("La mesa no tiene un ID de sesión activo para cobrar. Cierra y vuelve a abrir la mesa.");
      return;
    }
    const { balanceDue } = getTableFinancials(selectedTable);
    if (balanceDue <= 0) {
      setError("No hay saldo pendiente para cobrar");
      return;
    }
    setSessionBalanceDue(balanceDue);
    setIsPaymentSelectorOpen(true);
  }, [selectedTable]);

  const buildReceiptFromCheckout = (
    result: SessionCheckoutResult,
    tableNumber: number
  ): TableReceipt => {
    const summary = result.receiptSummary;
    const allItems =
      result.payments?.flatMap((p) => p.receipt?.items || []) ||
      result.payment?.receipt?.items ||
      [];

    return {
      receiptNumber:
        summary.receiptNumber || result.payment?.receipt?.receiptNumber || "N/A",
      issuedAt: summary.issuedAt || new Date().toISOString(),
      table: {
        number: tableNumber,
        location: result.table?.location || "indoor",
      },
      items: allItems.length
        ? allItems.map((i) => ({
            name: i.name,
            quantity: i.quantity,
            price: i.price,
            subtotal: i.price * i.quantity,
          }))
        : [
            {
              name: "Cuenta de mesa",
              quantity: 1,
              price: summary.total,
              subtotal: summary.total,
            },
          ],
      subtotal: summary.subtotal,
      discountTotal: summary.discountTotal,
      total: summary.total,
      method: summary.method as PaymentMethodId,
      change: summary.change,
      processedBy: { name: "Caja", role: "staff" },
      maintenanceUntil: summary.maintenanceUntil,
    };
  };

  const handleCheckoutSubmit = useCallback(
    async (method: PaymentMethodId, data?: PaymentSubmissionData) => {
      if (!selectedTable?.currentSessionId) return;
      setBusyAction("checkout");
      setError(null);
      try {
        const response = await createSessionCheckout({
          tableId: selectedTable._id,
          sessionId: selectedTable.currentSessionId,
          method,
          paymentDetails: {
            amountPaid: data?.amountPaid ?? sessionBalanceDue,
            notes: data?.notes,
            totalSplits: data?.totalSplits,
            cardDetails: data?.cardDetails,
          },
        });
        await fetchTables(true);
        setSelectedReceipt(buildReceiptFromCheckout(response, selectedTable.number));
        setIsReceiptModalOpen(true);
        const mins = response.receiptSummary?.maintenanceUntil
          ? Math.max(
              1,
              Math.round(
                (new Date(response.receiptSummary.maintenanceUntil).getTime() - Date.now()) /
                  60_000
              )
            )
          : 5;
        showToast(`Cuenta cerrada. Mesa en limpieza ~${mins} min.`);
        setIsPaymentSelectorOpen(false);
      } catch (err) {
        setError(
          err instanceof PaymentServiceError
            ? getPaymentErrorMessage(err)
            : err instanceof Error
              ? err.message
              : "Error al procesar el pago"
        );
      } finally {
        setBusyAction(null);
      }
    },
    [selectedTable, sessionBalanceDue, fetchTables, showToast]
  );

  const handleApplyTableDiscount = useCallback(
    async (discount: TableDiscountSubmission) => {
      if (!selectedTable) return;
      const openOrders = (selectedTable.orders || []).filter(
        (o) => o.sessionStatus === "open" && o.status !== "cancelled" && o.total > 0
      );
      if (openOrders.length === 0) {
        setError("No hay órdenes abiertas para aplicar el descuento");
        return;
      }

      setBusyAction("discount");
      setError(null);
      try {
        if (discount.targetOrderId !== "all") {
          await applyDiscountToOrder(discount.targetOrderId, {
            type: discount.type,
            value: discount.value,
            reason: discount.reason,
            note: discount.note,
          });
        } else if (discount.type === "PERCENT") {
          for (const ord of openOrders) {
            await applyDiscountToOrder(ord._id, {
              type: "PERCENT",
              value: discount.value,
              reason: discount.reason,
              note: discount.note,
            });
          }
        } else {
          // Monto fijo sobre toda la mesa: distribuir proporcionalmente al saldo de cada orden
          const totalAvailable = openOrders.reduce((s, o) => s + Number(o.total || 0), 0);
          let remainingFlat = Math.min(discount.value, totalAvailable);
          for (let idx = 0; idx < openOrders.length; idx++) {
            const ord = openOrders[idx];
            if (remainingFlat <= 0) break;
            const share =
              idx === openOrders.length - 1
                ? remainingFlat
                : Math.min(
                    Number(ord.total || 0),
                    Math.round(((Number(ord.total || 0) / totalAvailable) * discount.value) * 100) / 100
                  );
            if (share > 0) {
              await applyDiscountToOrder(ord._id, {
                type: "FLAT",
                value: share,
                reason: discount.reason,
                note: discount.note,
              });
              remainingFlat = Math.max(0, Math.round((remainingFlat - share) * 100) / 100);
            }
          }
        }

        const refreshedTables = await getTables();
        setTables(refreshedTables);
        const updatedTable = refreshedTables.find((t) => t._id === selectedTable._id);
        if (updatedTable) {
          setSessionBalanceDue(getTableFinancials(updatedTable).balanceDue);
        }
        showToast("Descuento aplicado a la cuenta de la mesa.");
      } catch (err) {
        setError(
          err instanceof PaymentServiceError
            ? getPaymentErrorMessage(err)
            : err instanceof Error
              ? err.message
              : "No se pudo aplicar el descuento"
        );
      } finally {
        setBusyAction(null);
      }
    },
    [selectedTable, showToast]
  );

  const openReservationLink = useCallback(() => {
    if (!selectedTable) return;
    const resId = getReservationInfo(selectedTable).id;
    if (resId) navigate(`/reservations?highlight=${resId}`);
  }, [selectedTable, navigate]);

  return {
    tables,
    filteredTables,
    selectedTable,
    selectedTableId,
    setSelectedTableId,
    loading,
    busyAction,
    error,
    clearError: () => setError(null),
    toastMessage,
    stats,
    view,
    setView,
    density,
    setDensity,
    locationFilter,
    setLocationFilter,
    statusFilter,
    setStatusFilter,
    search,
    setSearch,
    isEditLayoutMode,
    setIsEditLayoutMode,
    formTargetTable,
    setFormTargetTable,
    isOrderOpen,
    setIsOrderOpen,
    isPaymentHistoryOpen,
    setIsPaymentHistoryOpen,
    isReceiptModalOpen,
    setIsReceiptModalOpen,
    isAnalyticsOpen,
    setIsAnalyticsOpen,
    isPaymentSelectorOpen,
    setIsPaymentSelectorOpen,
    payments,
    selectedReceipt,
    sessionBalanceDue,
    fetchTables,
    handleOpenTable,
    handleCloseTable,
    handleReleaseMaintenance,
    handleSaveTable,
    handleDeleteTable,
    handleLayoutChange,
    handleAddTag,
    handleRemoveTag,
    handleOpenPaymentHistory,
    handleViewReceipt,
    handleStartOrder,
    handleOpenCheckout,
    handleCheckoutSubmit,
    handleApplyTableDiscount,
    seatTableReservation,
    openReservationLink,
  };
}
