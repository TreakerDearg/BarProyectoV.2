import { useMemo } from "react";
import { addDays, format, isSameDay, startOfDay } from "date-fns";
import { es } from "date-fns/locale";
import { CalendarCheck2, Clock, Crown, History, Search, Sparkles, Users, Wallet, X } from "lucide-react";
import type { SalonMode } from "../../../../store/salonUiStore";
import type { Reservation } from "../../types/reservation";
import type { ReservationTabView } from "../../hooks/useReservationsWorkspace";

interface ReservationsFiltersBarProps {
  reservations: Reservation[];
  activeView: ReservationTabView;
  onViewChange: (v: ReservationTabView) => void;
  counts: {
    pending: number;
    confirmed: number;
    history: number;
  };
  selectedDate: Date | null;
  onSelectDate: (d: Date | null) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  showVIPOnly: boolean;
  onToggleVIP: () => void;
  salonMode: SalonMode;
  stats: {
    todayCount: number;
    expectedCoversToday: number;
    vipActiveCount: number;
    totalDeposits: number;
  };
}

export default function ReservationsFiltersBar({
  reservations,
  activeView,
  onViewChange,
  counts,
  selectedDate,
  onSelectDate,
  searchQuery,
  onSearchChange,
  showVIPOnly,
  onToggleVIP,
  salonMode,
  stats,
}: ReservationsFiltersBarProps) {
  const days = useMemo(() => {
    const today = startOfDay(new Date());
    return Array.from({ length: 7 }, (_, i) => addDays(today, i));
  }, []);

  const dayCounts = useMemo(() => {
    const map: Record<string, number> = {};
    days.forEach((day) => {
      const key = format(day, "yyyy-MM-dd");
      map[key] = reservations.filter((r) => {
        const d = new Date(r.startTime);
        return (
          isSameDay(d, day) &&
          (r.status === "pending" || r.status === "confirmed" || r.status === "seated")
        );
      }).length;
    });
    return map;
  }, [days, reservations]);

  const tabs: { id: ReservationTabView; label: string; count: number; icon: typeof Clock }[] = [
    { id: "pending", label: "Por confirmar", count: counts.pending, icon: Clock },
    { id: "confirmed", label: "Confirmadas / En mesa", count: counts.confirmed, icon: CalendarCheck2 },
    { id: "history", label: "Historial", count: counts.history, icon: History },
  ];

  return (
    <div className="space-y-3">
      {/* Métricas opcionales */}
      {salonMode === "advanced" && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <MetricTile
            label="Por confirmar"
            value={String(counts.pending)}
            helper="Requieren respuesta"
            tone="warning"
            icon={Clock}
          />
          <MetricTile
            label="Cubiertos hoy"
            value={String(stats.expectedCoversToday)}
            helper={`${stats.todayCount} reservas en agenda`}
            tone="gold"
            icon={Users}
          />
          <MetricTile
            label="Clientes VIP activos"
            value={String(stats.vipActiveCount)}
            helper="Atención prioritaria"
            tone="accent"
            icon={Crown}
          />
          <MetricTile
            label="Señas registradas"
            value={`$${stats.totalDeposits.toLocaleString("es-AR")}`}
            helper="En reservas vigentes"
            tone="success"
            icon={Wallet}
          />
        </div>
      )}

      {/* Pestañas + búsqueda + VIP */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b border-[var(--dash-border)] pb-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Estados de reserva">
          {tabs.map(({ id, label, count, icon: Icon }) => {
            const active = activeView === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onViewChange(id)}
                className={`inline-flex items-center gap-2 rounded-[var(--dash-radius-control)] px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors min-h-[38px] ${
                  active
                    ? "bg-[var(--dash-surface-elevated)] text-[var(--dash-text)] border border-[var(--dash-border-strong)]"
                    : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-surface)] border border-transparent"
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 ${
                    active ? "text-[var(--dash-gold)]" : "text-[var(--dash-text-muted)]"
                  }`}
                />
                <span>{label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold dash-tabular ${
                    active
                      ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                      : "bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 md:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--dash-text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar cliente, teléfono o nota..."
              aria-label="Buscar reservas"
              className="h-9 w-full rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface)] pl-8 pr-8 text-xs sm:text-sm text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:border-[var(--dash-accent)] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Limpiar búsqueda"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleVIP}
            aria-pressed={showVIPOnly}
            className={`inline-flex items-center gap-1.5 rounded-[var(--dash-radius-control)] border px-3 h-9 text-xs font-semibold transition-colors ${
              showVIPOnly
                ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                : "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] hover:border-[var(--dash-border-strong)]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Solo VIP</span>
          </button>
        </div>
      </div>

      {/* Agenda por días sin recorte */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 dash-scrollbar">
        <button
          type="button"
          onClick={() => onSelectDate(null)}
          className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
            selectedDate === null
              ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
              : "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
          }`}
        >
          Todas las fechas
        </button>

        {days.map((day, idx) => {
          const key = format(day, "yyyy-MM-dd");
          const count = dayCounts[key] || 0;
          const active = selectedDate ? isSameDay(day, selectedDate) : false;
          const dayLabel =
            idx === 0
              ? `Hoy ${format(day, "d")}`
              : idx === 1
                ? `Mañana ${format(day, "d")}`
                : format(day, "EEE d", { locale: es });
          const cleanLabel = dayLabel.charAt(0).toUpperCase() + dayLabel.slice(1);

          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectDate(active ? null : day)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors dash-tabular ${
                active
                  ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] font-semibold"
                  : "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] hover:border-[var(--dash-border-strong)]"
              }`}
            >
              <span>{cleanLabel}</span>
              {count > 0 && (
                <span className="rounded-full bg-[var(--dash-surface-elevated)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--dash-text)]">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function MetricTile({
  label,
  value,
  helper,
  tone,
  icon: Icon,
}: {
  label: string;
  value: string;
  helper: string;
  tone: "warning" | "gold" | "accent" | "success";
  icon: typeof Clock;
}) {
  const toneClasses: Record<typeof tone, string> = {
    warning: "text-[var(--dash-warning-text)] bg-[var(--dash-warning-tint)]",
    gold: "text-[var(--dash-gold-text)] bg-[var(--dash-gold-tint)]",
    accent: "text-[var(--dash-accent-text)] bg-[var(--dash-accent-tint)]",
    success: "text-[var(--dash-success-text)] bg-[var(--dash-success-tint)]",
  };

  return (
    <div className="dash-panel flex items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-[var(--dash-text-muted)]">{label}</p>
        <p className="mt-0.5 text-lg font-bold text-[var(--dash-text)] dash-tabular truncate">
          {value}
        </p>
        <p className="text-[11px] text-[var(--dash-text-muted)] truncate">{helper}</p>
      </div>
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${toneClasses[tone]}`}>
        <Icon className="h-4 w-4" />
      </div>
    </div>
  );
}
