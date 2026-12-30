import { CalendarHeart, Moon, Sparkles, Sun, Sunset } from "lucide-react";
import type { Shift, User } from "../../types/user";
import type { ShiftSchedule, SpecialEvent } from "../../types/tracking";
import {
  SHIFT_COLOR_META,
  getCurrentWeekDateMap,
  getEventStyle,
  getEventsForDate,
  getWeeklyHeatmap,
  resolveEmployeeWeeklySchedule,
} from "../../utils/staffHelpers";

interface WeeklyHeatmapStripProps {
  user: Pick<User, "_id" | "shift" | "schedule">;
  shiftSchedules?: ShiftSchedule[];
  specialEvents?: SpecialEvent[];
  showLegend?: boolean;
}

const SHORT_DAY_LABEL: Record<string, string> = {
  monday: "Lu",
  tuesday: "Ma",
  wednesday: "Mi",
  thursday: "Ju",
  friday: "Vi",
  saturday: "Sá",
  sunday: "Do",
};

const SHIFT_ICON: Record<Shift, typeof Sun> = {
  morning: Sun,
  afternoon: Sunset,
  night: Moon,
  event: Sparkles,
};

export default function WeeklyHeatmapStrip({
  user,
  shiftSchedules = [],
  specialEvents = [],
  showLegend = false,
}: WeeklyHeatmapStripProps) {
  const { schedule, source } = resolveEmployeeWeeklySchedule(
    user,
    shiftSchedules
  );
  const { days, activeDays, totalHours, uniqueTypes, modeLabel } =
    getWeeklyHeatmap(schedule, user.shift);
  const weekDates = getCurrentWeekDateMap();

  const primaryType = uniqueTypes.length === 1 ? uniqueTypes[0] : null;
  const headerTone =
    activeDays === 0
      ? "text-[var(--dash-text-muted)]"
      : primaryType === "morning"
        ? "text-[var(--dash-gold-text)]"
        : primaryType === "afternoon"
          ? "text-[var(--dash-warning-text)]"
          : primaryType === "event"
            ? "text-[var(--dash-success-text)]"
            : "text-[var(--dash-accent-text)]";

  const statusText =
    activeDays === 0
      ? "Sin horario"
      : source === "shift"
        ? `${modeLabel} · ${totalHours} h`
        : `${modeLabel} · ${totalHours} h/sem`;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="text-[var(--dash-text-muted)]">Días asignados</span>
        <span className={`font-semibold dash-tabular ${headerTone}`}>
          {statusText}
        </span>
      </div>

      <div
        className="grid grid-cols-7 gap-1"
        role="group"
        aria-label="Días de trabajo y tipo de turno"
      >
        {days.map((d) => {
          const style = d.shiftType ? SHIFT_COLOR_META[d.shiftType] : null;
          const Icon = d.shiftType ? SHIFT_ICON[d.shiftType] : null;
          const dayEvents = getEventsForDate(specialEvents, weekDates[d.key]);
          const primaryEvent = dayEvents[0] || null;
          const eventVisual = primaryEvent ? getEventStyle(primaryEvent) : null;
          const replacesDay = primaryEvent?.mode === "replace";
          const eventTooltip = dayEvents
            .map((ev) => `Evento: ${ev.title} (${ev.startTime}-${ev.endTime})`)
            .join(" | ");

          const cellClass =
            replacesDay && eventVisual
              ? eventVisual.className
              : style
                ? style.pillCls
                : primaryEvent && eventVisual
                  ? eventVisual.className
                  : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] opacity-60";

          return (
            <div
              key={d.key}
              title={`${d.label}: ${d.shiftLabel}${d.active ? ` (${d.range}, ${d.hours} h)` : ""}${eventTooltip ? ` · ${eventTooltip}` : ""}`}
              style={
                (replacesDay || !style) && eventVisual?.style
                  ? eventVisual.style
                  : undefined
              }
              className={`relative flex flex-col items-center justify-center rounded-lg py-1.5 border text-[10px] font-semibold transition-colors ${cellClass}`}
            >
              {primaryEvent && eventVisual && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 w-2 h-2 rounded-full ring-1 ring-[var(--dash-surface)]"
                  style={{ backgroundColor: eventVisual.dotColor }}
                />
              )}
              <span className="leading-none">{SHORT_DAY_LABEL[d.key] || d.initial}</span>
              <span className="mt-1 h-2.5 flex items-center justify-center">
                {replacesDay && primaryEvent ? (
                  <CalendarHeart size={10} aria-hidden="true" />
                ) : Icon ? (
                  <Icon size={10} aria-hidden="true" />
                ) : primaryEvent ? (
                  <CalendarHeart size={10} aria-hidden="true" />
                ) : (
                  <span className="block h-0.5 w-3 rounded-full bg-[var(--dash-border-strong)]" />
                )}
              </span>
            </div>
          );
        })}
      </div>

      {showLegend && (
        <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[10px] text-[var(--dash-text-muted)]">
          {(["morning", "afternoon", "night", "event"] as Shift[]).map((t) => {
            const meta = SHIFT_COLOR_META[t];
            return (
              <span key={t} className="inline-flex items-center gap-1">
                <span className={`w-2 h-2 rounded-full ${meta.barCls}`} aria-hidden="true" />
                <span>{meta.label}</span>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
