import { useMemo, useState } from "react";
import {
  FileText,
  Search,
  User,
  Download,
  Trash2,
  CheckCircle,
  XCircle,
  Info,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

export type AuditAction =
  | "create"
  | "update"
  | "delete"
  | "export"
  | "import"
  | "backup"
  | "restore"
  | "login"
  | "logout";

export interface AuditLog {
  id: string;
  action: AuditAction;
  entity: string;
  activityType?: string;
  entityId?: string;
  userId: string;
  userName: string;
  userRole?: string;
  description?: string;
  timestamp: Date;
  changes?: Record<string, { from: unknown; to: unknown }>;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
}

interface Props {
  logs: AuditLog[];
  onExport?: () => void;
  onClear?: () => void;
}

const ACTION_LABELS: Record<AuditAction, string> = {
  create: "Creación",
  update: "Actualización",
  delete: "Eliminación",
  export: "Exportación",
  import: "Importación",
  backup: "Respaldo",
  restore: "Restauración",
  login: "Inicio de sesión",
  logout: "Cierre de sesión",
};

const ACTION_STYLE: Record<AuditAction, string> = {
  create: "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]",
  update: "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]",
  delete: "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]",
  export: "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]",
  import: "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]",
  backup: "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]",
  restore: "border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)]",
  login: "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]",
  logout: "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]",
};

function ActionIcon({ action }: { action: AuditAction }) {
  if (action === "create" || action === "login" || action === "backup") return <CheckCircle size={14} aria-hidden="true" />;
  if (action === "delete" || action === "logout") return <XCircle size={14} aria-hidden="true" />;
  return <Info size={14} aria-hidden="true" />;
}

export default function AuditLogSystem({ logs, onExport, onClear }: Props) {
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState<AuditAction | "all">("all");
  const [entityFilter, setEntityFilter] = useState<string>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const uniqueEntities = useMemo(() => [...new Set(logs.map((l) => l.entity))], [logs]);
  const uniqueActions = useMemo(() => [...new Set(logs.map((l) => l.action))], [logs]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((log) => {
      const matchesSearch =
        !q ||
        log.entity.toLowerCase().includes(q) ||
        log.userName.toLowerCase().includes(q) ||
        (log.description || "").toLowerCase().includes(q) ||
        (log.entityId || "").toLowerCase().includes(q);
      const matchesAction = actionFilter === "all" || log.action === actionFilter;
      const matchesEntity = entityFilter === "all" || log.entity === entityFilter;
      return matchesSearch && matchesAction && matchesEntity;
    });
  }, [logs, searchQuery, actionFilter, entityFilter]);

  const formatDate = (date: Date) =>
    new Intl.DateTimeFormat("es-AR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).format(date);

  return (
    <section className="rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] p-4 sm:p-5 space-y-4 shadow-[var(--dash-shadow-card)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px]">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por descripción, módulo o usuario..."
              aria-label="Buscar registros de auditoría"
              className="w-full h-9 pl-9 pr-3 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dash-gold)]"
            />
          </div>

          <select
            aria-label="Filtrar por acción"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value as AuditAction | "all")}
            className="h-9 px-3 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)]"
          >
            <option value="all">Todas las acciones</option>
            {uniqueActions.map((a) => (
              <option key={a} value={a}>
                {ACTION_LABELS[a] || a}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por módulo"
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            className="h-9 px-3 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)]"
          >
            <option value="all">Todos los módulos</option>
            {uniqueEntities.map((ent) => (
              <option key={ent} value={ent}>
                {ent}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onExport && (
            <button
              type="button"
              onClick={onExport}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-elevated)] text-xs font-medium text-[var(--dash-text)] hover:border-[var(--dash-border-strong)]"
            >
              <Download size={13} aria-hidden="true" />
              <span>Excel</span>
            </button>
          )}
          {onClear && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[var(--dash-radius-control)] border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-xs font-medium text-[var(--dash-danger-text)] hover:opacity-90"
            >
              <Trash2 size={13} aria-hidden="true" />
              <span>Depurar</span>
            </button>
          )}
        </div>
      </div>

      {filteredLogs.length === 0 ? (
        <div className="py-12 text-center rounded-[var(--dash-radius-control)] border border-dashed border-[var(--dash-border)] space-y-1.5">
          <FileText size={28} className="mx-auto text-[var(--dash-text-muted)] opacity-50" aria-hidden="true" />
          <p className="text-xs font-medium text-[var(--dash-text-muted)]">
            No hay registros de auditoría para los filtros actuales.
          </p>
        </div>
      ) : (
        <ul className="space-y-2 max-h-[540px] overflow-y-auto dash-scrollbar pr-1">
          {filteredLogs.map((log) => {
            const expanded = expandedId === log.id;
            const style = ACTION_STYLE[log.action] || ACTION_STYLE.update;
            const hasDetails =
              Boolean(log.metadata && Object.keys(log.metadata).length > 0) ||
              Boolean(log.changes && Object.keys(log.changes).length > 0);

            return (
              <li
                key={log.id}
                className="rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] border text-[11px] font-semibold shrink-0 mt-0.5 ${style}`}>
                      <ActionIcon action={log.action} />
                      {ACTION_LABELS[log.action] || log.action}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[var(--dash-text)] leading-snug">
                        {log.description || `${ACTION_LABELS[log.action] || log.action} en ${log.entity}`}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-[11px] text-[var(--dash-text-muted)]">
                        <span className="font-medium text-[var(--dash-text-secondary)]">{log.entity}</span>
                        {log.entityId && <span className="font-mono">#{log.entityId.slice(-6)}</span>}
                        <span className="inline-flex items-center gap-1">
                          <User size={11} aria-hidden="true" />
                          {log.userName}
                          {log.userRole ? ` (${log.userRole})` : ""}
                        </span>
                        {log.ipAddress && <span className="font-mono">{log.ipAddress}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] text-[var(--dash-text-muted)] tabular-nums whitespace-nowrap">
                      {formatDate(log.timestamp)}
                    </span>
                    {hasDetails && (
                      <button
                        type="button"
                        onClick={() => setExpandedId(expanded ? null : log.id)}
                        aria-expanded={expanded}
                        aria-label={expanded ? "Ocultar detalles" : "Ver detalles"}
                        className="p-1 rounded-[6px] border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                      >
                        {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      </button>
                    )}
                  </div>
                </div>

                {expanded && hasDetails && (
                  <div className="mt-2.5 pt-2.5 border-t border-[var(--dash-border)] space-y-2">
                    {log.changes && Object.keys(log.changes).length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {Object.entries(log.changes).map(([key, change]) => (
                          <div
                            key={key}
                            className="rounded-[6px] border border-[var(--dash-border)] bg-[var(--dash-surface)] px-2.5 py-1.5 text-[11px]"
                          >
                            <span className="font-semibold text-[var(--dash-text)] block">{key}</span>
                            <span className="text-[var(--dash-danger-text)] line-through mr-1.5">
                              {String(change.from)}
                            </span>
                            <span className="text-[var(--dash-success-text)]">{String(change.to)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {log.metadata && Object.keys(log.metadata).length > 0 && (
                      <pre className="text-[11px] font-mono text-[var(--dash-text-secondary)] bg-[var(--dash-surface)] border border-[var(--dash-border)] rounded-[6px] p-2.5 overflow-x-auto">
                        {JSON.stringify(log.metadata, null, 2)}
                      </pre>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <p className="text-[11px] text-[var(--dash-text-muted)] text-right tabular-nums">
        Mostrando {filteredLogs.length} de {logs.length} registros
      </p>
    </section>
  );
}
