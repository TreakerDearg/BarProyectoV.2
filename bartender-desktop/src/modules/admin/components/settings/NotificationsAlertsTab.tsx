import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  Loader2,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  X,
  Save,
} from "lucide-react";
import {
  createAlertRule,
  deleteAlertRule,
  evaluateAlertRulesNow,
  getAlertRules,
  getAlertStats,
  getAvailableMetrics,
  testAlertRule,
  toggleAlertRule,
  updateAlertRule,
  type AlertRule,
  type AlertStats,
} from "../../services/alertService";
import type { NotificationsConfig, SystemConfig } from "../../services/configService";
import { sendTestNotification } from "../../../../services/notificationService";
import { useNotifications } from "../../../../components/shared/notificationContext";
import { extractApiErrorMessage } from "../../../../utils/apiError";
import AlertRuleBuilder from "../AlertRuleBuilder";
import AlertDashboard from "../AlertDashboard";

interface NotificationsAlertsTabProps {
  config: SystemConfig | null;
  savingConfig: boolean;
  onConfigChange?: (next: SystemConfig) => void;
  onSaveConfig?: (e: React.FormEvent) => void;
  onNotify: (type: "success" | "error", message: string) => void;
}

const DEFAULT_NOTIF_CFG: NotificationsConfig = {
  soundEnabled: true,
  enableOrderAlerts: true,
  enableInventoryAlerts: true,
  enableReservationAlerts: true,
  enableRouletteAlerts: true,
  enableDelayedOrderAlerts: true,
  webhookEnabled: false,
  webhookUrl: "",
};

const PRIORITY_STYLE: Record<string, string> = {
  critical: "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]",
  high: "border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)]",
  medium: "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]",
  low: "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]",
};

const PRIORITY_LABEL: Record<string, string> = {
  critical: "Crítica",
  high: "Alta",
  medium: "Media",
  low: "Baja",
};

export default function NotificationsAlertsTab({
  config,
  savingConfig,
  onConfigChange,
  onSaveConfig,
  onNotify,
}: NotificationsAlertsTabProps) {
  const { unreadCount, refreshNotifications } = useNotifications();
  const [subTab, setSubTab] = useState<"rules" | "history" | "channels">("rules");
  const [rules, setRules] = useState<AlertRule[]>([]);
  const [stats, setStats] = useState<AlertStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingRule, setEditingRule] = useState<AlertRule | null>(null);
  const [savingRule, setSavingRule] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

  const metricLabel = (key: string) =>
    getAvailableMetrics().find((m) => m.key === key)?.label || key;

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [rulesData, statsData] = await Promise.all([getAlertRules(), getAlertStats()]);
      setRules(rulesData);
      setStats(statsData);
    } catch (err) {
      onNotify("error", extractApiErrorMessage(err, "No se pudieron cargar las alertas."));
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveRule = async (rule: Omit<AlertRule, "_id" | "createdAt" | "updatedAt">) => {
    setSavingRule(true);
    try {
      if (editingRule?._id) {
        await updateAlertRule(editingRule._id, rule);
        onNotify("success", "Regla de alerta actualizada.");
      } else {
        await createAlertRule(rule);
        onNotify("success", "Regla de alerta creada.");
      }
      setShowModal(false);
      setEditingRule(null);
      await loadData();
    } catch (err) {
      onNotify("error", extractApiErrorMessage(err, "No se pudo guardar la regla."));
    } finally {
      setSavingRule(false);
    }
  };

  const handleToggleRule = async (rule: AlertRule) => {
    if (!rule._id) return;
    try {
      await toggleAlertRule(rule._id, !rule.enabled);
      await loadData();
    } catch (err) {
      onNotify("error", extractApiErrorMessage(err, "No se pudo cambiar el estado."));
    }
  };

  const handleDeleteRule = async (id: string) => {
    try {
      await deleteAlertRule(id);
      setConfirmDeleteId(null);
      onNotify("success", "Regla eliminada.");
      await loadData();
    } catch (err) {
      onNotify("error", extractApiErrorMessage(err, "No se pudo eliminar la regla."));
    }
  };

  const handleTestRule = async (rule: AlertRule) => {
    if (!rule._id) return;
    setTestingId(rule._id);
    try {
      const res = await testAlertRule(rule);
      onNotify(
        res.triggered ? "error" : "success",
        `${rule.name}: ${res.message}`
      );
    } catch (err) {
      onNotify("error", extractApiErrorMessage(err, "Error al probar la regla."));
    } finally {
      setTestingId(null);
    }
  };

  const handleEvaluateAll = async () => {
    setEvaluating(true);
    try {
      const res = await evaluateAlertRulesNow();
      onNotify("success", `Evaluación lista: ${res.triggeredCount} alerta(s) disparada(s).`);
      await loadData();
      setHistoryRefreshKey((k) => k + 1);
      await refreshNotifications();
    } catch (err) {
      onNotify("error", extractApiErrorMessage(err, "No se pudieron evaluar las reglas."));
    } finally {
      setEvaluating(false);
    }
  };

  const handleSendTestNotif = async () => {
    setSendingTest(true);
    try {
      await sendTestNotification();
      onNotify("success", "Notificación de prueba enviada a la campana lateral.");
      await refreshNotifications();
    } catch (err) {
      onNotify("error", extractApiErrorMessage(err, "Error al enviar prueba."));
    } finally {
      setSendingTest(false);
    }
  };

  const notifCfg: NotificationsConfig = {
    ...DEFAULT_NOTIF_CFG,
    ...(config?.notifications || {}),
  };

  const updateNotifField = <K extends keyof NotificationsConfig>(
    key: K,
    value: NotificationsConfig[K]
  ) => {
    if (!config || !onConfigChange) return;
    onConfigChange({
      ...config,
      notifications: { ...notifCfg, [key]: value },
    });
  };

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Reglas activas", value: `${stats?.activeRules ?? 0} / ${stats?.totalRules ?? 0}` },
          { label: "Disparos hoy", value: String(stats?.triggersToday ?? 0) },
          { label: "Alertas sin resolver", value: String(stats?.activeTriggers ?? 0) },
          { label: "Notificaciones sin leer", value: String(unreadCount) },
        ].map((k) => (
          <div
            key={k.label}
            className="rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] p-4 shadow-[var(--dash-shadow-card)]"
          >
            <p className="text-[11px] font-medium text-[var(--dash-text-muted)]">{k.label}</p>
            <p className="text-xl font-bold text-[var(--dash-text)] tabular-nums mt-1">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Main container */}
      <section className="rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] p-4 sm:p-5 space-y-4 shadow-[var(--dash-shadow-card)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[var(--dash-border)] pb-3.5">
          <div className="inline-flex flex-wrap p-1 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]">
            {(
              [
                { id: "rules", label: "Reglas automáticas" },
                { id: "history", label: "Historial de disparos" },
                { id: "channels", label: "Canales y eventos" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`px-3 py-1.5 rounded-[6px] text-xs font-medium ${
                  subTab === t.id
                    ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                    : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={sendingTest}
              onClick={handleSendTestNotif}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-elevated)] text-xs font-medium text-[var(--dash-text)] disabled:opacity-50"
            >
              {sendingTest ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
              Probar campana
            </button>

            <button
              type="button"
              disabled={evaluating}
              onClick={handleEvaluateAll}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[var(--dash-radius-control)] border border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-xs font-medium text-[var(--dash-accent-text)] disabled:opacity-50"
            >
              {evaluating ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
              Evaluar ahora
            </button>

            {subTab === "rules" && (
              <button
                type="button"
                onClick={() => {
                  setEditingRule(null);
                  setShowModal(true);
                }}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[var(--dash-radius-control)] bg-[var(--dash-gold)] text-[#09090B] text-xs font-semibold hover:brightness-105"
              >
                <Plus size={14} />
                Nueva regla
              </button>
            )}
          </div>
        </div>

        {/* SUBTAB: RULES */}
        {subTab === "rules" && (
          <>
            {loading ? (
              <div className="py-12 text-center">
                <Loader2 size={22} className="mx-auto animate-spin text-[var(--dash-gold)]" />
              </div>
            ) : rules.length === 0 ? (
              <div className="py-12 text-center rounded-[var(--dash-radius-control)] border border-dashed border-[var(--dash-border)] space-y-2">
                <Bell size={32} className="mx-auto text-[var(--dash-text-muted)] opacity-45" aria-hidden="true" />
                <p className="text-sm font-medium text-[var(--dash-text)]">No hay reglas configuradas</p>
                <p className="text-xs text-[var(--dash-text-muted)]">
                  Crea tu primera regla (ej. avisar si hay insumos sin stock o pedidos demorados).
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                {rules.map((rule) => {
                  const confirming = confirmDeleteId === rule._id;
                  return (
                    <article
                      key={rule._id}
                      className="rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-sm font-semibold text-[var(--dash-text)] truncate">
                              {rule.name}
                            </h3>
                            <span
                              className={`px-2 py-0.5 rounded-[6px] border text-[10px] font-semibold ${
                                PRIORITY_STYLE[rule.priority] || PRIORITY_STYLE.medium
                              }`}
                            >
                              {PRIORITY_LABEL[rule.priority] || rule.priority}
                            </span>
                          </div>
                          {rule.description && (
                            <p className="text-xs text-[var(--dash-text-muted)] mt-0.5">
                              {rule.description}
                            </p>
                          )}
                        </div>

                        {confirming ? (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded border border-[var(--dash-border)] text-[11px] text-[var(--dash-text)]"
                            >
                              No
                            </button>
                            <button
                              type="button"
                              onClick={() => rule._id && void handleDeleteRule(rule._id)}
                              className="px-2 py-1 rounded bg-[var(--dash-danger)] text-white text-[11px] font-semibold"
                            >
                              Eliminar
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={testingId === rule._id}
                              onClick={() => void handleTestRule(rule)}
                              aria-label={`Probar regla ${rule.name}`}
                              title="Probar con métricas reales"
                              className="p-1.5 rounded-[6px] border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
                            >
                              {testingId === rule._id ? (
                                <Loader2 size={13} className="animate-spin" />
                              ) : (
                                <Play size={13} />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingRule(rule);
                                setShowModal(true);
                              }}
                              aria-label={`Editar regla ${rule.name}`}
                              className="p-1.5 rounded-[6px] border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(rule._id || null)}
                              aria-label={`Eliminar regla ${rule.name}`}
                              className="p-1.5 rounded-[6px] border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-muted)] hover:text-[var(--dash-danger-text)]"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="rounded-[6px] border border-[var(--dash-border)] bg-[var(--dash-surface)] px-3 py-2 text-xs text-[var(--dash-text-secondary)] tabular-nums">
                        {metricLabel(rule.condition.metric)} {rule.condition.operator} {rule.condition.value}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap gap-1.5">
                          {(rule.channels || []).map((ch) => (
                            <span
                              key={ch}
                              className="px-2 py-0.5 rounded-[6px] border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[10px] text-[var(--dash-text-muted)]"
                            >
                              {ch === "in_app" ? "Campana" : ch === "sound" ? "Sonido" : ch === "audit" ? "Auditoría" : "Webhook"}
                            </span>
                          ))}
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-[var(--dash-text-muted)] tabular-nums">
                            {rule.cooldownMinutes} min
                          </span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={rule.enabled}
                            aria-label={`${rule.enabled ? "Desactivar" : "Activar"} ${rule.name}`}
                            onClick={() => void handleToggleRule(rule)}
                            className={`relative inline-flex h-5 w-9 items-center rounded-full border transition-colors ${
                              rule.enabled
                                ? "bg-[var(--dash-success)] border-[var(--dash-success)]"
                                : "bg-[var(--dash-surface-elevated)] border-[var(--dash-border-strong)]"
                            }`}
                          >
                            <span
                              className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                                rule.enabled ? "translate-x-4" : "translate-x-0.5"
                              }`}
                            />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* SUBTAB: HISTORY */}
        {subTab === "history" && <AlertDashboard refreshKey={historyRefreshKey} />}

        {/* SUBTAB: CHANNELS */}
        {subTab === "channels" && config && onSaveConfig && (
          <form onSubmit={onSaveConfig} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {(
                [
                  { key: "enableOrderAlerts", label: "Nuevos pedidos", desc: "Avisa en la campana al ingresar pedidos." },
                  { key: "enableInventoryAlerts", label: "Stock bajo o agotado", desc: "Notifica cuando un insumo cruza el mínimo." },
                  { key: "enableReservationAlerts", label: "Reservas", desc: "Avisa sobre reservas creadas o pendientes." },
                  { key: "enableRouletteAlerts", label: "Premios legendarios", desc: "Registra jackpots de la ruleta de tragos." },
                  { key: "enableDelayedOrderAlerts", label: "Comandas demoradas", desc: "Alerta si se superan los minutos de Barra/Cocina." },
                  { key: "soundEnabled", label: "Sonido por defecto", desc: "Habilita el aviso sonoro global del local." },
                ] as const
              ).map(({ key, label, desc }) => (
                <div
                  key={key}
                  className="flex items-center justify-between gap-3 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-3.5 py-3"
                >
                  <div>
                    <p className="text-xs font-semibold text-[var(--dash-text)]">{label}</p>
                    <p className="text-[11px] text-[var(--dash-text-muted)]">{desc}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(notifCfg[key])}
                    aria-label={label}
                    onClick={() => updateNotifField(key, !notifCfg[key])}
                    className={`relative inline-flex h-5 w-10 shrink-0 items-center rounded-full border transition-colors ${
                      notifCfg[key]
                        ? "bg-[var(--dash-success)] border-[var(--dash-success)]"
                        : "bg-[var(--dash-surface-elevated)] border-[var(--dash-border-strong)]"
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                        notifCfg[key] ? "translate-x-5" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>

            <div className="rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[var(--dash-text)]">Webhook saliente (opcional)</p>
                  <p className="text-[11px] text-[var(--dash-text-muted)]">
                    Envía alertas críticas en JSON a un servicio externo.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notifCfg.webhookEnabled}
                  aria-label="Habilitar webhook saliente"
                  onClick={() => updateNotifField("webhookEnabled", !notifCfg.webhookEnabled)}
                  className={`relative inline-flex h-5 w-10 shrink-0 items-center rounded-full border transition-colors ${
                    notifCfg.webhookEnabled
                      ? "bg-[var(--dash-success)] border-[var(--dash-success)]"
                      : "bg-[var(--dash-surface-elevated)] border-[var(--dash-border-strong)]"
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                      notifCfg.webhookEnabled ? "translate-x-5" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>
              {notifCfg.webhookEnabled && (
                <input
                  type="url"
                  value={notifCfg.webhookUrl}
                  onChange={(e) => updateNotifField("webhookUrl", e.target.value)}
                  placeholder="https://..."
                  className="w-full h-9 px-3 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs text-[var(--dash-text)]"
                />
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingConfig}
                className="inline-flex items-center gap-2 min-h-[38px] px-4 rounded-[var(--dash-radius-control)] bg-[var(--dash-gold)] text-[#09090B] text-xs font-semibold disabled:opacity-50"
              >
                {savingConfig ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                Guardar canales
              </button>
            </div>
          </form>
        )}
      </section>

      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
        >
          <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border-strong)] shadow-[var(--dash-shadow-popover)] overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--dash-border)] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--dash-text)]">
                {editingRule ? "Editar regla de alerta" : "Nueva regla de alerta"}
              </h3>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => {
                  setShowModal(false);
                  setEditingRule(null);
                }}
                className="p-1.5 rounded-[6px] border border-[var(--dash-border)] text-[var(--dash-text-muted)]"
              >
                <X size={15} />
              </button>
            </div>
            <div className="p-5 overflow-y-auto dash-scrollbar">
              <AlertRuleBuilder
                initialRule={editingRule || undefined}
                onSubmit={(r) => void handleSaveRule(r)}
                onCancel={() => {
                  setShowModal(false);
                  setEditingRule(null);
                }}
                saving={savingRule}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
