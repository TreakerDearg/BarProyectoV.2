import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Bell, Check, Loader2 } from "lucide-react";
import {
  acknowledgeAlertTrigger,
  getAlertTriggers,
  resolveAlertTrigger,
  type AlertTrigger,
} from "../services/alertService";

const STATUS_META: Record<AlertTrigger["status"], { label: string; cls: string }> = {
  active: {
    label: "Activa",
    cls: "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]",
  },
  acknowledged: {
    label: "Reconocida",
    cls: "border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)]",
  },
  resolved: {
    label: "Resuelta",
    cls: "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]",
  },
};

export default function AlertDashboard({ refreshKey = 0 }: { refreshKey?: number }) {
  const [triggers, setTriggers] = useState<AlertTrigger[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchTriggers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAlertTriggers({
        status: filterStatus !== "all" ? filterStatus : undefined,
        limit: 80,
      });
      setTriggers(data);
    } catch {
      setTriggers([]);
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => {
    void fetchTriggers();
  }, [fetchTriggers, refreshKey]);

  const handleAck = async (id: string) => {
    setBusyId(id);
    try {
      await acknowledgeAlertTrigger(id);
      await fetchTriggers();
    } finally {
      setBusyId(null);
    }
  };

  const handleResolve = async (id: string) => {
    setBusyId(id);
    try {
      await resolveAlertTrigger(id);
      await fetchTriggers();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <p className="text-xs text-[var(--dash-text-muted)]">
          Historial de disparos registrados por el motor de alertas.
        </p>
        <select
          aria-label="Filtrar disparos por estado"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="h-8 px-2.5 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)]"
        >
          <option value="all">Todos los estados</option>
          <option value="active">Activas</option>
          <option value="acknowledged">Reconocidas</option>
          <option value="resolved">Resueltas</option>
        </select>
      </div>

      {loading ? (
        <div className="py-10 text-center">
          <Loader2 size={22} className="mx-auto animate-spin text-[var(--dash-gold)]" />
        </div>
      ) : triggers.length === 0 ? (
        <div className="py-10 text-center rounded-[var(--dash-radius-control)] border border-dashed border-[var(--dash-border)] space-y-1.5">
          <Bell size={28} className="mx-auto text-[var(--dash-text-muted)] opacity-45" aria-hidden="true" />
          <p className="text-xs font-medium text-[var(--dash-text)]">Sin disparos registrados</p>
          <p className="text-[11px] text-[var(--dash-text-muted)]">
            Pulsa Evaluar ahora para comprobar todas las reglas activas contra los datos reales.
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {triggers.map((t) => {
            const st = STATUS_META[t.status] || STATUS_META.active;
            return (
              <li
                key={t._id}
                className="rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <AlertTriangle size={15} className="text-[var(--dash-warning-text)] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-[var(--dash-text)]">{t.ruleName}</span>
                      <span className={`px-2 py-0.5 rounded-[6px] border text-[10px] font-semibold ${st.cls}`}>
                        {st.label}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--dash-text-secondary)] mt-0.5">
                      {t.message || `Valor medido: ${t.metricValue} (${t.condition.metric} ${t.condition.operator} ${t.condition.value})`}
                    </p>
                    <p className="text-[11px] text-[var(--dash-text-muted)] mt-1 tabular-nums">
                      {new Date(t.triggeredAt).toLocaleString("es-AR")}
                    </p>
                  </div>
                </div>

                {t.status !== "resolved" && (
                  <div className="flex items-center gap-2 shrink-0">
                    {t.status === "active" && (
                      <button
                        type="button"
                        disabled={busyId === t._id}
                        onClick={() => void handleAck(t._id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] border border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] text-[11px] font-medium text-[var(--dash-warning-text)]"
                      >
                        Reconocer
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === t._id}
                      onClick={() => void handleResolve(t._id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[11px] font-medium text-[var(--dash-success-text)]"
                    >
                      <Check size={12} />
                      Resolver
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
