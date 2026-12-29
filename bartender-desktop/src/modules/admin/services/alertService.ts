import api from "../../../services/api";

export type AlertOperator = ">" | "<" | "=" | "!=" | ">=" | "<=";
export type NotificationChannel = "in_app" | "sound" | "audit" | "webhook";
export type AlertPriority = "low" | "medium" | "high" | "critical";

export interface AlertCondition {
  type: "threshold" | "rate" | "anomaly";
  metric: string;
  operator: AlertOperator;
  value: number;
  timeWindow?: string;
  aggregation?: "sum" | "avg" | "max" | "min" | "count";
}

export interface AlertRule {
  _id?: string;
  name: string;
  description: string;
  enabled: boolean;
  condition: AlertCondition;
  channels: NotificationChannel[];
  webhookUrl?: string;
  priority: AlertPriority;
  cooldownMinutes: number;
  lastTriggeredAt?: string | null;
  triggerCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface AlertTrigger {
  _id: string;
  ruleId: string;
  ruleName: string;
  triggeredAt: string;
  metricValue: number;
  condition: AlertCondition;
  priority: AlertPriority;
  message: string;
  status: "active" | "acknowledged" | "resolved";
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
}

export interface AlertStats {
  totalRules: number;
  activeRules: number;
  totalTriggers: number;
  activeTriggers: number;
  triggersToday: number;
  triggersThisWeek: number;
}

const unwrap = <T,>(res: unknown): T => {
  const rec = res as { data?: T } | null | undefined;
  return (rec?.data ?? res) as T;
};

export async function getAlertRules(): Promise<AlertRule[]> {
  const res = await api.get("/alerts/rules");
  const data = unwrap<{ rules?: AlertRule[] }>(res);
  return Array.isArray(data?.rules) ? data.rules : [];
}

export async function createAlertRule(
  rule: Omit<AlertRule, "_id" | "createdAt" | "updatedAt">
): Promise<AlertRule | null> {
  const res = await api.post("/alerts/rules", rule);
  const data = unwrap<{ rule?: AlertRule }>(res);
  return data?.rule ?? null;
}

export async function updateAlertRule(
  id: string,
  rule: Partial<AlertRule>
): Promise<AlertRule | null> {
  const res = await api.put(`/alerts/rules/${id}`, rule);
  const data = unwrap<{ rule?: AlertRule }>(res);
  return data?.rule ?? null;
}

export async function deleteAlertRule(id: string): Promise<boolean> {
  await api.delete(`/alerts/rules/${id}`);
  return true;
}

export async function toggleAlertRule(id: string, enabled: boolean): Promise<AlertRule | null> {
  const res = await api.patch(`/alerts/rules/${id}/toggle`, { enabled });
  const data = unwrap<{ rule?: AlertRule }>(res);
  return data?.rule ?? null;
}

export async function testAlertRule(
  rule: Pick<AlertRule, "condition">
): Promise<{ success: boolean; triggered: boolean; currentValue: number; message: string }> {
  const res = await api.post("/alerts/rules/test", { condition: rule.condition });
  return unwrap(res);
}

export async function evaluateAlertRulesNow(): Promise<{ triggeredCount: number }> {
  const res = await api.post("/alerts/evaluate", { respectCooldown: false });
  const data = unwrap<{ triggeredCount?: number }>(res);
  return { triggeredCount: Number(data?.triggeredCount ?? 0) };
}

export async function getAlertTriggers(filters?: {
  ruleId?: string;
  status?: string;
  limit?: number;
}): Promise<AlertTrigger[]> {
  const qs = new URLSearchParams();
  if (filters?.ruleId) qs.set("ruleId", filters.ruleId);
  if (filters?.status && filters.status !== "all") qs.set("status", filters.status);
  if (filters?.limit) qs.set("limit", String(filters.limit));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await api.get(`/alerts/triggers${suffix}`);
  const data = unwrap<{ triggers?: AlertTrigger[] }>(res);
  return Array.isArray(data?.triggers) ? data.triggers : [];
}

export async function acknowledgeAlertTrigger(triggerId: string): Promise<void> {
  await api.post(`/alerts/triggers/${triggerId}/acknowledge`);
}

export async function resolveAlertTrigger(triggerId: string): Promise<void> {
  await api.post(`/alerts/triggers/${triggerId}/resolve`);
}

export async function getAlertStats(): Promise<AlertStats> {
  const res = await api.get("/alerts/stats");
  const data = unwrap<{ stats?: AlertStats }>(res);
  return (
    data?.stats ?? {
      totalRules: 0,
      activeRules: 0,
      totalTriggers: 0,
      activeTriggers: 0,
      triggersToday: 0,
      triggersThisWeek: 0,
    }
  );
}

export function getAvailableMetrics(): Array<{ key: string; label: string; description: string }> {
  return [
    { key: "inventory.low", label: "Insumos bajo mínimo", description: "Insumos con stock igual o menor al mínimo" },
    { key: "inventory.empty", label: "Insumos sin stock", description: "Insumos agotados (stock en 0)" },
    { key: "orders.active", label: "Pedidos abiertos", description: "Pedidos pendientes, en preparación o listos" },
    { key: "orders.delayed", label: "Pedidos demorados", description: "Pedidos que superan el tiempo máximo configurado" },
    { key: "orders.today_sales", label: "Ventas de hoy", description: "Total facturado en la jornada actual" },
    { key: "orders.today_count", label: "Cantidad de pedidos hoy", description: "Pedidos no cancelados del día" },
    { key: "tables.occupied", label: "Mesas ocupadas", description: "Mesas ocupadas o en cobro" },
    { key: "reservations.pending", label: "Reservas pendientes hoy", description: "Reservas confirmadas o pendientes del día" },
    { key: "employees.on_shift", label: "Personal en turno", description: "Colaboradores con fichaje abierto" },
  ];
}

export function getAvailableOperators(): Array<{ key: AlertOperator; label: string }> {
  return [
    { key: ">", label: "Mayor que (>)" },
    { key: ">=", label: "Mayor o igual (>=)" },
    { key: "<", label: "Menor que (<)" },
    { key: "<=", label: "Menor o igual (<=)" },
    { key: "=", label: "Igual a (=)" },
    { key: "!=", label: "Diferente de (!=)" },
  ];
}

export function getNotificationChannels(): Array<{ key: NotificationChannel; label: string; description: string }> {
  return [
    { key: "in_app", label: "Campana en App", description: "Guarda el aviso en la bandeja lateral" },
    { key: "sound", label: "Aviso sonoro", description: "Reproduce un tono breve en la estación" },
    { key: "audit", label: "Auditoría", description: "Registra el disparo en ActivityLog" },
    { key: "webhook", label: "Webhook HTTP", description: "Envía un POST JSON a una URL externa" },
  ];
}
