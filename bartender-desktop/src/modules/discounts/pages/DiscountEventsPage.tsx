import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Info,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { pricingService, type PricingEvent } from "../services/pricingService";
import { getEventTypeMeta } from "../utils/discountFormatters";
import { socketService } from "../../../services/socket";

type EventFilter = "all" | "multiplier" | "promotions" | "discounts" | "system";

const FILTERS: Array<{ id: EventFilter; label: string }> = [
  { id: "all", label: "Todos" },
  { id: "multiplier", label: "Multiplicador" },
  { id: "promotions", label: "Promociones" },
  { id: "discounts", label: "Descuentos" },
  { id: "system", label: "Sistema" },
];

function getLevelStyle(level: string) {
  switch (level) {
    case "ok":
      return {
        border: "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)]",
        icon: <CheckCircle2 size={15} className="text-[var(--dash-success-text)] shrink-0 mt-0.5" />,
      };
    case "warn":
      return {
        border: "border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)]",
        icon: <AlertCircle size={15} className="text-[var(--dash-warning-text)] shrink-0 mt-0.5" />,
      };
    case "error":
      return {
        border: "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)]",
        icon: <ShieldAlert size={15} className="text-[var(--dash-danger-text)] shrink-0 mt-0.5" />,
      };
    default:
      return {
        border: "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)]",
        icon: <Info size={15} className="text-[var(--dash-accent-text)] shrink-0 mt-0.5" />,
      };
  }
}

export default function DiscountEventsPage() {
  const [events, setEvents] = useState<PricingEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [countdown, setCountdown] = useState(30);
  const [filter, setFilter] = useState<EventFilter>("all");
  const countdownRef = useRef<number | null>(null);

  const loadEvents = useCallback(async () => {
    try {
      const data = await pricingService.getPricingEvents();
      setEvents(Array.isArray(data) ? data : []);
      setCountdown(30);
    } catch {
      // Silencio controlado para mantener estabilidad visual
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
    const poll = window.setInterval(loadEvents, 30_000);
    countdownRef.current = window.setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 30 : prev - 1));
    }, 1000);

    const socket = socketService.connect();
    const onNewEvent = (evt: PricingEvent) => {
      if (!evt?._id) return;
      setEvents((prev) => [evt, ...prev.filter((e) => e._id !== evt._id)].slice(0, 60));
    };
    socket?.on("pricing:event", onNewEvent);

    return () => {
      window.clearInterval(poll);
      if (countdownRef.current) window.clearInterval(countdownRef.current);
      socket?.off("pricing:event", onNewEvent);
    };
  }, [loadEvents]);

  const filteredEvents = useMemo(() => {
    if (filter === "all") return events;
    return events.filter((ev) => {
      const t = ev.type || "";
      if (filter === "multiplier") return t === "MULTIPLIER_CHANGE";
      if (filter === "promotions")
        return t === "PROMOTION_ACTIVATED" || t === "HAPPY_HOUR_STARTED";
      if (filter === "discounts") return t.startsWith("DISCOUNT_");
      return t === "SYSTEM_CONFIG" || (!t.startsWith("DISCOUNT_") && t !== "MULTIPLIER_CHANGE" && t !== "PROMOTION_ACTIVATED" && t !== "HAPPY_HOUR_STARTED");
    });
  }, [events, filter]);

  return (
    <div className="space-y-4">
      <div className="dash-panel p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  active
                    ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                    : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[11px] font-medium text-[var(--dash-text-muted)] dash-tabular">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--dash-success)] animate-pulse" />
            Actualiza en {countdown}s
          </span>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              loadEvents();
            }}
            aria-label="Actualizar auditoría"
            className="p-2 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      <div className="space-y-2">
        {loading && events.length === 0 ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-16 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface)] animate-pulse"
            />
          ))
        ) : filteredEvents.length === 0 ? (
          <div className="dash-panel py-12 text-center space-y-2">
            <Clock size={22} className="mx-auto text-[var(--dash-text-muted)]" />
            <p className="text-sm font-medium text-[var(--dash-text)]">
              Sin eventos en esta categoría
            </p>
            <p className="text-xs text-[var(--dash-text-muted)]">
              Los cambios de multiplicador, promociones y descuentos aparecerán aquí en tiempo real.
            </p>
          </div>
        ) : (
          filteredEvents.map((ev) => {
            const style = getLevelStyle(ev.level);
            const typeMeta = getEventTypeMeta(ev.type);
            const rawTitle =
              ev.title === "Base multiplier applied"
                ? "Multiplicador global actualizado"
                : ev.title;

            return (
              <div
                key={ev._id}
                className={`rounded-xl border px-4 py-3 flex items-start justify-between gap-4 ${style.border}`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  {style.icon}
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs font-semibold text-[var(--dash-text)]">
                        {rawTitle}
                      </p>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-medium border ${typeMeta.badgeClass}`}
                      >
                        {typeMeta.label}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--dash-text-secondary)]">
                      {ev.detail}
                    </p>
                  </div>
                </div>

                <span className="text-[11px] text-[var(--dash-text-muted)] shrink-0 dash-tabular">
                  {ev.createdAt
                    ? formatDistanceToNow(new Date(ev.createdAt), {
                        addSuffix: true,
                        locale: es,
                      })
                    : ""}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
