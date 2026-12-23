import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { isSameDay } from "date-fns";
import {
  cleanupExpiredReservations,
  createReservation,
  deleteReservation,
  getReservations,
  updateReservation,
  updateReservationStatus,
} from "../services/reservationService";
import {
  connectSalonSockets,
  onReservationCreated,
  onReservationDeleted,
  onReservationUpdated,
} from "../../../services/socket";
import { useSalonUiStore } from "../../../store/salonUiStore";
import { useAuthStore } from "../../../store/authStore";
import type { Reservation, ReservationStatus } from "../types/reservation";
import { getReservationId, getReservationTableId } from "../utils/reservationFormatters";

export type ReservationTabView = "pending" | "confirmed" | "history";

type ReservationApiResponse =
  | Reservation[]
  | { reservations?: Reservation[]; data?: Reservation[] };

function normalizeList(data: ReservationApiResponse): Reservation[] {
  const raw = Array.isArray(data)
    ? data
    : Array.isArray(data?.reservations)
      ? data.reservations
      : Array.isArray(data?.data)
        ? data.data
        : [];
  return raw.map((r) => ({ ...r, _id: getReservationId(r) }));
}

export function useReservationsWorkspace() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const salonMode = useSalonUiStore((s) => s.mode);
  const setSalonMode = useSalonUiStore((s) => s.setMode);

  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [postSeatTableId, setPostSeatTableId] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<ReservationTabView>("confirmed");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilterDate, setSelectedFilterDate] = useState<Date | null>(null);
  const [showVIPOnly, setShowVIPOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingReservation, setEditingReservation] = useState<Reservation | null>(null);
  const [whatsappTarget, setWhatsappTarget] = useState<Reservation | null>(null);

  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 5500);
  }, []);

  const fetchReservations = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const response = await getReservations({ page: 1, limit: 150 });
      setReservations(normalizeList(response));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar las reservas");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReservations();
  }, [fetchReservations]);

  useEffect(() => {
    const token = localStorage.getItem("token") || undefined;
    connectSalonSockets(token);

    const handleUpdate = (payload: Reservation) => {
      const id = getReservationId(payload);
      if (!id) return;
      const norm = { ...payload, _id: id };
      setReservations((prev) => {
        const exists = prev.some((r) => getReservationId(r) === id);
        return exists
          ? prev.map((r) => (getReservationId(r) === id ? norm : r))
          : [norm, ...prev];
      });
    };

    const handleCreated = (payload: Reservation) => {
      const id = getReservationId(payload);
      if (!id) return;
      const norm = { ...payload, _id: id };
      setReservations((prev) =>
        prev.some((r) => getReservationId(r) === id) ? prev : [norm, ...prev]
      );
    };

    const handleDelete = (payload: string | { id?: string; _id?: string }) => {
      const id = typeof payload === "string" ? payload : payload?.id || payload?._id;
      if (!id) return;
      setReservations((prev) => prev.filter((r) => getReservationId(r) !== id));
      setSelectedId((curr) => (curr === id ? null : curr));
    };

    const cleanups = [
      onReservationCreated((p) => handleCreated(p as unknown as Reservation)),
      onReservationUpdated((p) => handleUpdate(p as unknown as Reservation)),
      onReservationDeleted((p) => handleDelete(p)),
    ];
    return () => cleanups.forEach((fn) => fn());
  }, []);

  useEffect(() => {
    const h = searchParams.get("highlight");
    if (!h) return;
    setHighlightId(h);
    setSelectedId(h);
    const t = window.setTimeout(() => setHighlightId(null), 8000);
    return () => window.clearTimeout(t);
  }, [searchParams]);

  const selectedReservation = useMemo(
    () => reservations.find((r) => getReservationId(r) === selectedId) || null,
    [reservations, selectedId]
  );

  const isAdminOrManager = useMemo(() => {
    const role = (user?.role || "").toLowerCase();
    return role === "admin" || role === "manager";
  }, [user?.role]);

  const counts = useMemo(
    () => ({
      pending: reservations.filter((r) => r.status === "pending").length,
      confirmed: reservations.filter(
        (r) => r.status === "confirmed" || r.status === "seated"
      ).length,
      history: reservations.filter(
        (r) =>
          r.status === "completed" ||
          r.status === "cancelled" ||
          r.status === "no-show"
      ).length,
    }),
    [reservations]
  );

  const stats = useMemo(() => {
    const today = new Date(nowMs);
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayActive = reservations.filter((r) => {
      if (r.status !== "pending" && r.status !== "confirmed" && r.status !== "seated") {
        return false;
      }
      const start = new Date(r.startTime);
      return start >= today && start < tomorrow;
    });

    const radarToday = todayActive
      .filter((r) => r.status === "pending" || r.status === "confirmed")
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
      .slice(0, 6);

    const expiredPendingCount = reservations.filter((r) => {
      if (r.status !== "pending" && r.status !== "confirmed") return false;
      const end = new Date(r.endTime || r.startTime).getTime();
      return !Number.isNaN(end) && end < nowMs;
    }).length;

    const activeAll = reservations.filter(
      (r) => r.status === "pending" || r.status === "confirmed" || r.status === "seated"
    );
    const expectedCoversToday = todayActive.reduce((sum, r) => sum + (r.guests || 0), 0);
    const vipActiveCount = activeAll.filter((r) => r.isVIP).length;
    const totalDeposits = activeAll.reduce((sum, r) => sum + (r.deposit || 0), 0);

    return {
      todayCount: todayActive.length,
      expectedCoversToday,
      vipActiveCount,
      totalDeposits,
      radarToday,
      expiredPendingCount,
      nextArrival: radarToday[0] || null,
    };
  }, [reservations, nowMs]);

  const filteredReservations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reservations
      .filter((r) => {
        if (activeView === "pending" && r.status !== "pending") return false;
        if (
          activeView === "confirmed" &&
          r.status !== "confirmed" &&
          r.status !== "seated"
        ) {
          return false;
        }
        if (
          activeView === "history" &&
          r.status !== "completed" &&
          r.status !== "cancelled" &&
          r.status !== "no-show"
        ) {
          return false;
        }
        if (showVIPOnly && !r.isVIP) return false;
        if (selectedFilterDate && !isSameDay(new Date(r.startTime), selectedFilterDate)) {
          return false;
        }
        if (q) {
          const matchName = r.customerName.toLowerCase().includes(q);
          const matchPhone = r.customerPhone.toLowerCase().includes(q);
          const matchNotes = (r.notes || "").toLowerCase().includes(q);
          if (!matchName && !matchPhone && !matchNotes) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  }, [reservations, activeView, searchQuery, selectedFilterDate, showVIPOnly]);

  const totalPages = Math.max(1, Math.ceil(filteredReservations.length / itemsPerPage));
  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredReservations.slice(start, start + itemsPerPage);
  }, [filteredReservations, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeView, searchQuery, selectedFilterDate, showVIPOnly]);

  const handleSave = useCallback(
    async (data: Partial<Reservation> & { _id?: string }) => {
      setBusyAction("save");
      setError(null);
      try {
        if (data._id) {
          await updateReservation(data._id, data);
          showToast("Reserva actualizada.");
        } else {
          await createReservation(data);
          showToast("Reserva registrada.");
        }
        setIsFormOpen(false);
        setEditingReservation(null);
        await fetchReservations(true);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Error al guardar la reserva";
        setError(msg);
        throw err;
      } finally {
        setBusyAction(null);
      }
    },
    [fetchReservations, showToast]
  );

  const handleStatusChange = useCallback(
    async (id: string, status: ReservationStatus) => {
      setBusyAction(`status:${id}`);
      setError(null);
      try {
        const target = reservations.find((r) => getReservationId(r) === id);
        await updateReservationStatus(id, status);
        await fetchReservations(true);
        if (status === "seated") {
          const tid = target ? getReservationTableId(target) : null;
          if (tid) setPostSeatTableId(tid);
          showToast("Clientes sentados en mesa.");
        } else if (status === "confirmed") {
          showToast("Reserva confirmada.");
        } else if (status === "completed") {
          showToast("Reserva finalizada.");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo cambiar el estado");
      } finally {
        setBusyAction(null);
      }
    },
    [reservations, fetchReservations, showToast]
  );

  const handleDelete = useCallback(
    async (id: string) => {
      setBusyAction(`delete:${id}`);
      setError(null);
      try {
        await deleteReservation(id);
        setSelectedId((curr) => (curr === id ? null : curr));
        await fetchReservations(true);
        showToast("Reserva eliminada.");
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo eliminar la reserva");
      } finally {
        setBusyAction(null);
      }
    },
    [fetchReservations, showToast]
  );

  const handleCleanupExpired = useCallback(async () => {
    setBusyAction("cleanup");
    setError(null);
    try {
      const res = (await cleanupExpiredReservations()) as {
        processed?: number;
        tablesReleased?: number;
      };
      await fetchReservations(true);
      const count = res?.processed ?? 0;
      showToast(
        count > 0
          ? `${count} reserva(s) vencida(s) pasadas a historial.`
          : "No había reservas vencidas pendientes."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron limpiar las reservas vencidas");
    } finally {
      setBusyAction(null);
    }
  }, [fetchReservations, showToast]);

  return {
    reservations,
    filteredReservations,
    paginatedItems,
    counts,
    stats,
    nowMs,
    loading,
    busyAction,
    error,
    clearError: () => setError(null),
    toastMessage,
    postSeatTableId,
    clearPostSeatBanner: () => setPostSeatTableId(null),
    openPostSeatTable: () => {
      if (postSeatTableId) {
        navigate(`/tables?table=${postSeatTableId}&order=1`);
        setPostSeatTableId(null);
      }
    },
    highlightId,
    selectedReservation,
    selectedId,
    setSelectedId,
    activeView,
    setActiveView,
    searchQuery,
    setSearchQuery,
    selectedFilterDate,
    setSelectedFilterDate,
    showVIPOnly,
    setShowVIPOnly,
    currentPage,
    setCurrentPage,
    totalPages,
    salonMode,
    setSalonMode,
    isAdminOrManager,
    isFormOpen,
    editingReservation,
    openCreateForm: () => {
      setEditingReservation(null);
      setIsFormOpen(true);
    },
    openEditForm: (r: Reservation) => {
      setEditingReservation(r);
      setIsFormOpen(true);
    },
    closeForm: () => {
      setIsFormOpen(false);
      setEditingReservation(null);
    },
    whatsappTarget,
    setWhatsappTarget,
    fetchReservations,
    handleSave,
    handleStatusChange,
    handleDelete,
    handleCleanupExpired,
  };
}
