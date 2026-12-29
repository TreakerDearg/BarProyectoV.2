import { useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import {
  getAvailableMetrics,
  getAvailableOperators,
  getNotificationChannels,
  type AlertCondition,
  type AlertOperator,
  type AlertPriority,
  type AlertRule,
  type NotificationChannel,
} from "../services/alertService";

interface AlertRuleBuilderProps {
  initialRule?: AlertRule;
  onSubmit: (rule: Omit<AlertRule, "_id" | "createdAt" | "updatedAt">) => void;
  onCancel: () => void;
  saving: boolean;
}

const inputCls =
  "w-full h-9 px-3 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dash-gold)]";

export default function AlertRuleBuilder({
  initialRule,
  onSubmit,
  onCancel,
  saving,
}: AlertRuleBuilderProps) {
  const [formData, setFormData] = useState<Omit<AlertRule, "_id" | "createdAt" | "updatedAt">>({
    name: initialRule?.name || "",
    description: initialRule?.description || "",
    enabled: initialRule?.enabled ?? true,
    condition: initialRule?.condition || {
      type: "threshold",
      metric: "inventory.low",
      operator: ">",
      value: 0,
      timeWindow: "",
      aggregation: "count",
    },
    channels: initialRule?.channels || ["in_app", "sound"],
    webhookUrl: initialRule?.webhookUrl || "",
    priority: initialRule?.priority || "medium",
    cooldownMinutes: initialRule?.cooldownMinutes ?? 30,
  });

  const metrics = getAvailableMetrics();
  const operators = getAvailableOperators();
  const channels = getNotificationChannels();

  const updateCondition = (patch: Partial<AlertCondition>) => {
    setFormData((prev) => ({
      ...prev,
      condition: { ...prev.condition, ...patch },
    }));
  };

  const toggleChannel = (ch: NotificationChannel) => {
    setFormData((prev) => ({
      ...prev,
      channels: prev.channels.includes(ch)
        ? prev.channels.filter((c) => c !== ch)
        : [...prev.channels, ch],
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    onSubmit({
      ...formData,
      name: formData.name.trim(),
      description: formData.description.trim(),
      channels: formData.channels.length > 0 ? formData.channels : ["in_app"],
    });
  };

  const selectedMetric = metrics.find((m) => m.key === formData.condition.metric);

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label htmlFor="ar-name" className="block text-[11px] font-medium text-[var(--dash-text-secondary)] mb-1">
            Nombre de la regla *
          </label>
          <input
            id="ar-name"
            required
            value={formData.name}
            onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
            placeholder="Ej: Alerta de stock crítico"
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="ar-priority" className="block text-[11px] font-medium text-[var(--dash-text-secondary)] mb-1">
              Prioridad
            </label>
            <select
              id="ar-priority"
              value={formData.priority}
              onChange={(e) => setFormData((p) => ({ ...p, priority: e.target.value as AlertPriority }))}
              className={inputCls}
            >
              <option value="low">Baja</option>
              <option value="medium">Media</option>
              <option value="high">Alta</option>
              <option value="critical">Crítica</option>
            </select>
          </div>
          <div>
            <label htmlFor="ar-cooldown" className="block text-[11px] font-medium text-[var(--dash-text-secondary)] mb-1">
              Espera (min)
            </label>
            <input
              id="ar-cooldown"
              type="number"
              min={0}
              value={formData.cooldownMinutes}
              onChange={(e) =>
                setFormData((p) => ({ ...p, cooldownMinutes: Math.max(0, Number(e.target.value) || 0) }))
              }
              className={`${inputCls} tabular-nums`}
            />
          </div>
        </div>
      </div>

      <div>
        <label htmlFor="ar-desc" className="block text-[11px] font-medium text-[var(--dash-text-secondary)] mb-1">
          Descripción
        </label>
        <input
          id="ar-desc"
          value={formData.description}
          onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
          placeholder="Qué situación detecta esta alerta"
          className={inputCls}
        />
      </div>

      <div className="rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-4 space-y-3">
        <p className="text-xs font-semibold text-[var(--dash-text)]">Condición de disparo</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="ar-metric" className="block text-[11px] text-[var(--dash-text-muted)] mb-1">
              Métrica real
            </label>
            <select
              id="ar-metric"
              value={formData.condition.metric}
              onChange={(e) => updateCondition({ metric: e.target.value })}
              className={inputCls}
            >
              {metrics.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ar-op" className="block text-[11px] text-[var(--dash-text-muted)] mb-1">
              Operador
            </label>
            <select
              id="ar-op"
              value={formData.condition.operator}
              onChange={(e) => updateCondition({ operator: e.target.value as AlertOperator })}
              className={inputCls}
            >
              {operators.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ar-val" className="block text-[11px] text-[var(--dash-text-muted)] mb-1">
              Valor umbral
            </label>
            <input
              id="ar-val"
              type="number"
              value={formData.condition.value}
              onChange={(e) => updateCondition({ value: Number(e.target.value) })}
              className={`${inputCls} tabular-nums`}
            />
          </div>
        </div>
        {selectedMetric && (
          <p className="text-[11px] text-[var(--dash-text-muted)]">
            {selectedMetric.description}. Disparar si {selectedMetric.label.toLowerCase()} {formData.condition.operator} {formData.condition.value}.
          </p>
        )}
      </div>

      <div className="space-y-2.5">
        <p className="text-xs font-semibold text-[var(--dash-text)]">Canales de entrega</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {channels.map((ch) => {
            const active = formData.channels.includes(ch.key);
            return (
              <button
                key={ch.key}
                type="button"
                onClick={() => toggleChannel(ch.key)}
                className={`text-left px-3 py-2.5 rounded-[var(--dash-radius-control)] border transition-colors ${
                  active
                    ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                    : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]"
                }`}
              >
                <span className="text-xs font-semibold block">{ch.label}</span>
                <span className="text-[11px] text-[var(--dash-text-muted)]">{ch.description}</span>
              </button>
            );
          })}
        </div>

        {formData.channels.includes("webhook") && (
          <div>
            <label htmlFor="ar-webhook" className="block text-[11px] text-[var(--dash-text-muted)] mb-1">
              URL de webhook (POST JSON)
            </label>
            <input
              id="ar-webhook"
              type="url"
              value={formData.webhookUrl || ""}
              onChange={(e) => setFormData((p) => ({ ...p, webhookUrl: e.target.value }))}
              placeholder="https://..."
              className={inputCls}
            />
          </div>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--dash-border)]">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] text-xs font-medium text-[var(--dash-text)]"
        >
          <X size={14} />
          Cancelar
        </button>
        <button
          type="submit"
          disabled={saving || !formData.name.trim()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--dash-radius-control)] bg-[var(--dash-gold)] text-[#09090B] text-xs font-semibold hover:brightness-105 disabled:opacity-50"
        >
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
          Guardar regla
        </button>
      </div>
    </form>
  );
}
