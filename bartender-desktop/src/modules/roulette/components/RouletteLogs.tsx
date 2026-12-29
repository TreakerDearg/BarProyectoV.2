import { useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import type { RouletteLogEntry } from "../types/roulette";
import RarityBadge from "./RarityBadge";

interface RouletteLogsProps {
  logs: RouletteLogEntry[];
  onRefresh?: () => void;
}

type FilterType = "all" | "spin" | "update" | "create" | "toggle" | "delete" | "system";

const TYPE_META: Record<
  RouletteLogEntry["type"],
  { label: string; className: string }
> = {
  spin: {
    label: "Giro",
    className: "bg-[var(--dash-success-tint)] text-[var(--dash-success-text)] border-[var(--dash-success-border)]",
  },
  update: {
    label: "Config",
    className: "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border-[var(--dash-gold-border)]",
  },
  create: {
    label: "Alta",
    className: "bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)] border-[var(--dash-accent-border)]",
  },
  toggle: {
    label: "Estado",
    className: "bg-[var(--dash-surface-elevated)] text-[var(--dash-text-secondary)] border-[var(--dash-border)]",
  },
  delete: {
    label: "Baja",
    className: "bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)] border-[var(--dash-danger-border)]",
  },
  system: {
    label: "Sistema",
    className: "bg-[var(--dash-surface-elevated)] text-[var(--dash-text-secondary)] border-[var(--dash-border)]",
  },
};

export default function RouletteLogs({ logs, onRefresh }: RouletteLogsProps) {
  const [filter, setFilter] = useState<FilterType>("all");

  const filtered = useMemo(() => {
    if (filter === "all") return logs;
    return logs.filter((l) => l.type === filter);
  }, [logs, filter]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: logs.length };
    logs.forEach((l) => {
      map[l.type] = (map[l.type] || 0) + 1;
    });
    return map;
  }, [logs]);

  return (
    <section className="rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] p-4 sm:p-5 space-y-3.5 shadow-[var(--dash-shadow-card)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--dash-border)] pb-3">
        <div>
          <h3 className="text-sm font-semibold text-[var(--dash-text)]">Historial persistido</h3>
          <p className="text-xs text-[var(--dash-text-muted)] tabular-nums">
            {filtered.length} eventos registrados en base de datos
          </p>
        </div>
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-elevated)] text-xs font-medium text-[var(--dash-text)] hover:border-[var(--dash-border-strong)]"
          >
            <RefreshCw size={12} aria-hidden="true" />
            <span>Recargar</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { key: "all", label: "Todos" },
            { key: "spin", label: "Giros" },
            { key: "update", label: "Config" },
            { key: "create", label: "Altas" },
            { key: "toggle", label: "Estados" },
            { key: "delete", label: "Bajas" },
            { key: "system", label: "Sistema" },
          ] as const
        ).map(({ key, label }) => {
          const active = filter === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-2.5 py-1 rounded-[6px] border text-xs font-medium transition-colors tabular-nums ${
                active
                  ? "bg-[var(--dash-gold-tint)] border-[var(--dash-gold-border)] text-[var(--dash-gold-text)]"
                  : "border-[var(--dash-border)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
              }`}
            >
              {label} ({counts[key] || 0})
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="py-10 text-center rounded-[var(--dash-radius-control)] border border-dashed border-[var(--dash-border)] text-xs text-[var(--dash-text-muted)]">
          No hay eventos en esta categoría todavía.
        </div>
      ) : (
        <ul className="space-y-2 max-h-[520px] overflow-y-auto dash-scrollbar pr-1">
          {filtered.map((log) => {
            const meta = TYPE_META[log.type] ?? TYPE_META.system;
            const actor =
              log.performedBy && typeof log.performedBy === "object"
                ? log.performedBy.name
                : log.userId && typeof log.userId === "object"
                ? log.userId.name
                : null;
            const ts = new Date(log.createdAt);
            const formatted = !Number.isNaN(ts.getTime())
              ? ts.toLocaleString("es-AR", {
                  day: "2-digit",
                  month: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "";

            return (
              <li
                key={log._id}
                className="rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`px-2 py-0.5 rounded-[6px] border text-[11px] font-semibold ${meta.className}`}>
                      {meta.label}
                    </span>
                    {log.resultDetails?.rarity && (
                      <RarityBadge rarity={log.resultDetails.rarity} size="sm" />
                    )}
                    {log.resultDetails?.pityTriggered && (
                      <span className="px-2 py-0.5 rounded-[6px] border text-[11px] font-medium bg-[var(--dash-accent-tint)] border-[var(--dash-accent-border)] text-[var(--dash-accent-text)]">
                        Pity
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-[var(--dash-text-muted)] tabular-nums">
                    {formatted}
                  </span>
                </div>
                <p className="text-xs font-medium text-[var(--dash-text)] leading-snug">
                  {log.message}
                </p>
                {(actor || log.location) && (
                  <p className="text-[11px] text-[var(--dash-text-muted)]">
                    {actor ? `Por ${actor}` : "Automático"}
                    {log.location ? ` · Origen: ${log.location}` : ""}
                    {typeof log.resultDetails?.probability === "number"
                      ? ` · Prob: ${log.resultDetails.probability.toFixed(1)}%`
                      : ""}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
