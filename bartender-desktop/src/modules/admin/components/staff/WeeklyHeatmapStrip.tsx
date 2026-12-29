import type { User } from "../../types/user";
import type { ShiftSchedule } from "../../types/tracking";
import {
  getWeeklyHeatmap,
  resolveEmployeeWeeklySchedule,
} from "../../utils/staffHelpers";

interface WeeklyHeatmapStripProps {
  user: Pick<User, "_id" | "shift" | "schedule">;
  shiftSchedules?: ShiftSchedule[];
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

export default function WeeklyHeatmapStrip({
  user,
  shiftSchedules = [],
}: WeeklyHeatmapStripProps) {
  const { schedule, source } = resolveEmployeeWeeklySchedule(
    user,
    shiftSchedules
  );
  const { days, activeDays, totalHours } = getWeeklyHeatmap(schedule);

  const statusText =
    source === "custom"
      ? `${totalHours} h / sem`
      : source === "shift"
        ? `Según turno (${totalHours} h)`
        : "Sin horario";

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="text-[var(--dash-text-muted)]">
          Días disponibles
        </span>
        <span
          className={`font-semibold dash-tabular ${
            activeDays > 0
              ? source === "custom"
                ? "text-[var(--dash-gold-text)]"
                : "text-[var(--dash-accent-text)]"
              : "text-[var(--dash-text-muted)]"
          }`}
        >
          {statusText}
        </span>
      </div>

      <div
        className="grid grid-cols-7 gap-1"
        role="group"
        aria-label="Días disponibles en la semana"
      >
        {days.map((d) => (
          <div
            key={d.key}
            title={`${d.label}: ${d.range}${d.active ? ` (${d.hours} h)` : ""}`}
            className={`flex flex-col items-center justify-center rounded-lg py-1.5 border text-[10px] font-semibold transition-colors ${
              d.active
                ? source === "custom"
                  ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                  : "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]"
                : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] opacity-60"
            }`}
          >
            <span>{SHORT_DAY_LABEL[d.key] || d.initial}</span>
            <span
              className={`mt-1 h-1 w-4 rounded-full ${
                d.active
                  ? source === "custom"
                    ? "bg-[var(--dash-gold)]"
                    : "bg-[var(--dash-accent)]"
                  : "bg-[var(--dash-border)]"
              }`}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
