import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  Award,
  Calendar,
  Clock,
  DollarSign,
  Loader2,
  ShoppingBag,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import {
  generateTableAnalytics as apiGenerateTableAnalytics,
  getTableAnalyticsById,
  getTablePayments,
  getTables,
} from "../../services/tableService";
import { formatCurrency, getZoneLabel } from "../../utils/tableFormatters";

interface AnalyticsRecord {
  date: string;
  revenue?: { totalRevenue?: number };
  occupancy?: { totalSessions?: number; occupancyRate?: number };
  payments?: { paymentMethods?: Record<string, number> };
  performance?: { score?: number; turnoverRate?: number; efficiency?: number };
  performanceGrade?: string;
  alerts?: { longSessions: number; lowRevenue: number };
}

interface PaymentRecord {
  method?: string;
  amount?: number;
  receipt?: {
    items?: Array<{
      name?: string;
      quantity?: number;
      price?: number;
      subtotal?: number;
    }>;
  };
}

interface AnalyticsData {
  table: {
    _id: string;
    number: number;
    capacity: number;
    location: string;
  };
  analytics: AnalyticsRecord[];
  historical: {
    averageRevenue: number;
    averageOccupancy: number;
    averageSessionDuration: number;
    totalRevenue: number;
    totalSessions: number;
  };
}

interface TableAnalyticsDashboardProps {
  tableId: string;
  onClose: () => void;
}

const CHART_PALETTE = [
  "var(--dash-gold)",
  "var(--dash-accent)",
  "var(--dash-success)",
  "var(--dash-warning)",
];

const METHOD_NAMES: Record<string, string> = {
  cash: "Efectivo",
  card: "Tarjeta",
  transfer: "Transferencia",
  split: "Dividida",
  other: "Otros",
};

export default function TableAnalyticsDashboard({
  tableId,
  onClose,
}: TableAnalyticsDashboardProps) {
  const [tables, setTables] = useState<
    Array<{ _id: string; number: number; status: string; location?: string }>
  >([]);
  const [activeTableId, setActiveTableId] = useState(tableId);
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [paymentsList, setPaymentsList] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<"daily" | "weekly" | "monthly">("daily");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setActiveTableId(tableId);
  }, [tableId]);

  useEffect(() => {
    getTables()
      .then((list) => setTables(Array.isArray(list) ? list : []))
      .catch(() => setTables([]));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [analyticsResult, paymentsResult] = await Promise.all([
        getTableAnalyticsById(activeTableId, { period }),
        getTablePayments(activeTableId),
      ]);
      if (analyticsResult && typeof analyticsResult === "object") {
        setData(analyticsResult as AnalyticsData);
      } else {
        setData(null);
      }
      setPaymentsList(Array.isArray(paymentsResult) ? paymentsResult : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudieron cargar las analíticas"
      );
    } finally {
      setLoading(false);
    }
  }, [activeTableId, period]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const generateAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);
      const today = new Date().toISOString().split("T")[0];
      await apiGenerateTableAnalytics(activeTableId, { date: today, period });
      await fetchAnalytics();
    } catch {
      setError("No se pudo actualizar el cálculo analítico");
      setLoading(false);
    }
  };

  const aggregatedItems = useMemo(() => {
    const map: Record<string, { quantity: number; total: number }> = {};
    paymentsList.forEach((payment) => {
      (payment.receipt?.items || []).forEach((item) => {
        const name = item.name || "Producto";
        const quantity = Number(item.quantity || 0);
        const subtotal = Number(item.subtotal || (item.price || 0) * quantity);
        if (!map[name]) map[name] = { quantity: 0, total: 0 };
        map[name].quantity += quantity;
        map[name].total += subtotal;
      });
    });

    return Object.entries(map)
      .map(([name, val]) => ({ name, ...val }))
      .sort((a, b) => b.quantity - a.quantity);
  }, [paymentsList]);

  const aggregatedMethods = useMemo(() => {
    const map: Record<string, { count: number; total: number }> = {};
    paymentsList.forEach((p) => {
      const m = p.method || "other";
      if (!map[m]) map[m] = { count: 0, total: 0 };
      map[m].count += 1;
      map[m].total += Number(p.amount || 0);
    });
    return Object.entries(map)
      .map(([method, val]) => ({
        method,
        displayName: METHOD_NAMES[method] || method,
        ...val,
      }))
      .filter((m) => m.count > 0);
  }, [paymentsList]);

  const chartData = useMemo(
    () =>
      (data?.analytics || []).map((a) => ({
        date: new Date(a.date).toLocaleDateString("es-AR", {
          day: "2-digit",
          month: "short",
        }),
        revenue: a.revenue?.totalRevenue || 0,
        occupancy: a.occupancy?.occupancyRate || 0,
      })),
    [data]
  );

  const paymentMethodsData = useMemo(() => {
    if (!data?.analytics?.length) return [];
    const pm = data.analytics[0].payments?.paymentMethods;
    return [
      { name: "Efectivo", value: pm?.cash || 0 },
      { name: "Transferencia", value: pm?.transfer || 0 },
      { name: "Tarjeta", value: pm?.card || 0 },
      { name: "QR", value: pm?.qr || 0 },
    ].filter((i) => i.value > 0);
  }, [data]);

  const latest = data?.analytics?.[0];

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Analítica histórica de mesa"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--dash-border)] px-6 py-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[var(--dash-text)] dash-tabular">
                  {data
                    ? `Analítica Mesa #${String(data.table.number).padStart(2, "0")} · ${getZoneLabel(data.table.location)}`
                    : "Analítica de mesa"}
                </h2>
                <p className="text-xs text-[var(--dash-text-muted)]">
                  Facturación histórica, ocupación y productos consumidos
                </p>
              </div>
            </div>

            {tables.length > 0 && (
              <select
                value={activeTableId}
                onChange={(e) => setActiveTableId(e.target.value)}
                aria-label="Seleccionar otra mesa"
                className="dash-select h-9 text-xs"
              >
                {tables.map((t) => (
                  <option key={t._id} value={t._id}>
                    Mesa #{String(t.number).padStart(2, "0")} ({getZoneLabel(t.location)})
                  </option>
                ))}
              </select>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar analítica"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-6 py-3">
          <div className="flex items-center gap-1.5">
            {(["daily", "weekly", "monthly"] as const).map((p) => {
              const active = period === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                      : "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
                  }`}
                >
                  {p === "daily" ? "Diario" : p === "weekly" ? "Semanal" : "Mensual"}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={generateAnalytics}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--dash-text)] hover:border-[var(--dash-accent)] disabled:opacity-50"
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>Recalcular período</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 dash-scrollbar">
          {loading ? (
            <div className="flex items-center justify-center gap-2.5 py-20 text-sm text-[var(--dash-text-muted)]">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--dash-accent)]" />
              <span>Cargando analíticas históricas...</span>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-16 text-center space-y-3">
              <AlertTriangle className="h-8 w-8 text-[var(--dash-danger)]" />
              <p className="text-sm font-semibold text-[var(--dash-text)]">{error}</p>
              <button
                type="button"
                onClick={fetchAnalytics}
                className="rounded-lg bg-[var(--dash-accent)] px-4 py-2 text-xs font-semibold text-[var(--dash-on-accent)]"
              >
                Reintentar
              </button>
            </div>
          ) : !data ? (
            <div className="flex flex-col items-center justify-center py-16 text-center space-y-3">
              <AlertTriangle className="h-8 w-8 text-[var(--dash-warning)]" />
              <p className="text-sm text-[var(--dash-text-muted)]">
                Todavía no hay registros analíticos generados para esta mesa.
              </p>
              <button
                type="button"
                onClick={generateAnalytics}
                className="rounded-lg bg-[var(--dash-gold)] px-4 py-2 text-xs font-bold text-[#09090B]"
              >
                Generar reporte inicial
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <AnalyticsStat
                  label="Facturación total"
                  value={formatCurrency(data.historical.totalRevenue)}
                  icon={DollarSign}
                />
                <AnalyticsStat
                  label="Sesiones totales"
                  value={String(data.historical.totalSessions)}
                  icon={Users}
                />
                <AnalyticsStat
                  label="Ocupación promedio"
                  value={`${data.historical.averageOccupancy.toFixed(1)}%`}
                  icon={TrendingUp}
                />
                <AnalyticsStat
                  label="Duración media"
                  value={`${Math.round(data.historical.averageSessionDuration)} min`}
                  icon={Clock}
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="dash-panel p-4 min-w-0">
                  <h3 className="mb-3 text-xs font-semibold text-[var(--dash-text-secondary)]">
                    Facturación por fecha
                  </h3>
                  <div className="h-52 w-full">
                    <ResponsiveContainer width="100%" height={208}>
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--dash-chart-grid)" />
                        <XAxis dataKey="date" stroke="var(--dash-chart-axis)" fontSize={11} />
                        <YAxis stroke="var(--dash-chart-axis)" fontSize={11} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "var(--dash-surface-elevated)",
                            border: "1px solid var(--dash-border-strong)",
                            borderRadius: 8,
                            color: "var(--dash-text)",
                          }}
                        />
                        <Bar dataKey="revenue" fill="var(--dash-gold)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="dash-panel p-4 min-w-0">
                  <h3 className="mb-3 text-xs font-semibold text-[var(--dash-text-secondary)]">
                    Evolución de ocupación (%)
                  </h3>
                  <div className="h-52 w-full">
                    <ResponsiveContainer width="100%" height={208}>
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--dash-chart-grid)" />
                        <XAxis dataKey="date" stroke="var(--dash-chart-axis)" fontSize={11} />
                        <YAxis stroke="var(--dash-chart-axis)" fontSize={11} domain={[0, 100]} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "var(--dash-surface-elevated)",
                            border: "1px solid var(--dash-border-strong)",
                            borderRadius: 8,
                            color: "var(--dash-text)",
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="occupancy"
                          stroke="var(--dash-accent)"
                          strokeWidth={2}
                          dot={{ fill: "var(--dash-accent)" }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {paymentMethodsData.length > 0 && (
                <div className="dash-panel p-4 flex flex-col sm:flex-row items-center gap-6">
                  <div className="h-44 w-56 shrink-0">
                    <ResponsiveContainer width="100%" height={176}>
                      <PieChart>
                        <Pie
                          data={paymentMethodsData}
                          cx="50%"
                          cy="50%"
                          innerRadius={48}
                          outerRadius={70}
                          paddingAngle={4}
                          dataKey="value"
                        >
                          {paymentMethodsData.map((_e, idx) => (
                            <Cell
                              key={idx}
                              fill={CHART_PALETTE[idx % CHART_PALETTE.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-2 text-xs">
                    <h3 className="font-semibold text-[var(--dash-text-secondary)]">
                      Distribución de cobros del último período
                    </h3>
                    {paymentMethodsData.map((m, idx) => (
                      <div key={m.name} className="flex items-center gap-2 dash-tabular">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: CHART_PALETTE[idx % CHART_PALETTE.length] }}
                        />
                        <span className="text-[var(--dash-text-muted)]">{m.name}:</span>
                        <span className="font-bold text-[var(--dash-text)]">{m.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="dash-panel p-4 flex flex-col h-72">
                  <h3 className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--dash-text-secondary)]">
                    <ShoppingBag className="h-3.5 w-3.5 text-[var(--dash-gold)]" />
                    <span>Productos más consumidos</span>
                  </h3>
                  <div className="flex-1 overflow-y-auto dash-scrollbar">
                    {aggregatedItems.length === 0 ? (
                      <p className="py-12 text-center text-xs text-[var(--dash-text-muted)]">
                        Sin consumo histórico registrado.
                      </p>
                    ) : (
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[var(--dash-border)] text-[var(--dash-text-muted)]">
                            <th className="pb-2 font-medium">Producto</th>
                            <th className="pb-2 text-center font-medium">Cant.</th>
                            <th className="pb-2 text-right font-medium">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--dash-border)] dash-tabular">
                          {aggregatedItems.map((it) => (
                            <tr key={it.name}>
                              <td className="py-2 text-[var(--dash-text)] truncate max-w-[180px]">
                                {it.name}
                              </td>
                              <td className="py-2 text-center text-[var(--dash-gold-text)] font-semibold">
                                {it.quantity}
                              </td>
                              <td className="py-2 text-right text-[var(--dash-success-text)] font-semibold">
                                {formatCurrency(it.total)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>

                <div className="dash-panel p-4 flex flex-col h-72">
                  <h3 className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--dash-text-secondary)]">
                    <DollarSign className="h-3.5 w-3.5 text-[var(--dash-gold)]" />
                    <span>Cobros por método</span>
                  </h3>
                  <div className="flex-1 overflow-y-auto dash-scrollbar">
                    {aggregatedMethods.length === 0 ? (
                      <p className="py-12 text-center text-xs text-[var(--dash-text-muted)]">
                        Sin cobros registrados en esta mesa.
                      </p>
                    ) : (
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[var(--dash-border)] text-[var(--dash-text-muted)]">
                            <th className="pb-2 font-medium">Método</th>
                            <th className="pb-2 text-center font-medium">Pagos</th>
                            <th className="pb-2 text-right font-medium">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--dash-border)] dash-tabular">
                          {aggregatedMethods.map((m) => (
                            <tr key={m.method}>
                              <td className="py-2 text-[var(--dash-text)]">{m.displayName}</td>
                              <td className="py-2 text-center text-[var(--dash-accent-text)] font-semibold">
                                {m.count}
                              </td>
                              <td className="py-2 text-right text-[var(--dash-success-text)] font-semibold">
                                {formatCurrency(m.total)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </div>

              {latest && (
                <div className="dash-panel p-4 space-y-3">
                  <h3 className="text-xs font-semibold text-[var(--dash-text-secondary)]">
                    Rendimiento del último cierre
                  </h3>
                  <div className="grid grid-cols-3 gap-4 text-xs dash-tabular">
                    <div>
                      <p className="text-[var(--dash-text-muted)]">Índice</p>
                      <p className="mt-1 text-xl font-bold text-[var(--dash-text)]">
                        {latest.performance?.score ?? 0}/100
                        {latest.performanceGrade ? ` (${latest.performanceGrade})` : ""}
                      </p>
                    </div>
                    <div>
                      <p className="text-[var(--dash-text-muted)]">Rotación</p>
                      <p className="mt-1 text-xl font-bold text-[var(--dash-text)]">
                        {(latest.performance?.turnoverRate ?? 0).toFixed(2)}/h
                      </p>
                    </div>
                    <div>
                      <p className="text-[var(--dash-text-muted)]">Eficiencia</p>
                      <p className="mt-1 text-xl font-bold text-[var(--dash-text)]">
                        {formatCurrency(latest.performance?.efficiency ?? 0)}/min
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function AnalyticsStat({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof DollarSign;
}) {
  return (
    <div className="dash-panel flex items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <p className="text-xs text-[var(--dash-text-muted)] truncate">{label}</p>
        <p className="mt-1 text-lg font-bold text-[var(--dash-text)] dash-tabular truncate">
          {value}
        </p>
      </div>
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]">
        <Icon className="h-4 w-4" />
      </div>
    </div>
  );
}
