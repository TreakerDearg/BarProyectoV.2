import type { UserSchedule } from "../../types/user";
import { getWeeklyHeatmap } from "../../utils/staffHelpers";

interface WeeklyHeatmapStripProps {
  schedule?: UserSchedule;
}

export default function WeeklyHeatmapStrip({ schedule }: WeeklyHeatmapStripProps) {
  const { days, activeDays, totalHours } = getWeeklyHeatmap(schedule);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-[var(--dash-text-muted)]">
          Disponibilidad semanal
        </span>
        <span className="font-semibold text-[var(--dash-text-secondary)] dash-tabular">
          {activeDays > 0 ? `${totalHours} h / sem` : "Sin horario"}
        </span>
      </div>

      <div
        className="grid grid-cols-7 gap-1"
        role="group"
        aria-label="Mapa de disponibilidad semanal"
      >
        {days.map((d) => (
          <div
            key={d.key}
            title={`${d.label}: ${d.range}`}
            className={`flex flex-col items-center justify-center rounded-lg py-1 border text-[10px] font-semibold transition-colors ${
              d.active
                ? "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]"
                : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
            }`}
          >
            <span>{d.initial}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
