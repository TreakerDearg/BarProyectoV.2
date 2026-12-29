import type { DaySchedule, Shift, User as UserType, UserSchedule } from "../types/user";
import type { TodayAttendanceStats } from "../services/attendanceService";

export const DAYS_OF_WEEK: {
  key: keyof UserSchedule;
  label: string;
  short: string;
  initial: string;
}[] = [
  { key: "monday", label: "Lunes", short: "Lun", initial: "L" },
  { key: "tuesday", label: "Martes", short: "Mar", initial: "M" },
  { key: "wednesday", label: "Miércoles", short: "Mié", initial: "X" },
  { key: "thursday", label: "Jueves", short: "Jue", initial: "J" },
  { key: "friday", label: "Viernes", short: "Vie", initial: "V" },
  { key: "saturday", label: "Sábado", short: "Sáb", initial: "S" },
  { key: "sunday", label: "Domingo", short: "Dom", initial: "D" },
];

export const ROLE_META: Record<
  string,
  { label: string; badgeCls: string; stationFallback: string }
> = {
  admin: {
    label: "Administrador",
    badgeCls:
      "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]",
    stationFallback: "Administración y control",
  },
  bartender: {
    label: "Bartender",
    badgeCls:
      "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]",
    stationFallback: "Barra principal",
  },
  waiter: {
    label: "Mozo / Salón",
    badgeCls:
      "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]",
    stationFallback: "Salón principal",
  },
  kitchen: {
    label: "Cocina",
    badgeCls:
      "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]",
    stationFallback: "Cocina y pase",
  },
  cashier: {
    label: "Caja",
    badgeCls:
      "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]",
    stationFallback: "Caja central",
  },
};

export const SHIFT_LABELS: Record<Shift, { label: string; hours: string }> = {
  morning: { label: "Turno mañana", hours: "08:00 a 16:00" },
  afternoon: { label: "Turno tarde", hours: "16:00 a 00:00" },
  night: { label: "Turno noche", hours: "20:00 a 04:00" },
  event: { label: "Evento especial", hours: "Horario variable" },
};

export function formatStaffMoney(value: number | undefined | null): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "$0";
  return `$${Math.round(num).toLocaleString("es-AR")}`;
}

export function formatHours(hours: number | undefined | null): string {
  const num = Number(hours ?? 0);
  if (!Number.isFinite(num) || num <= 0) return "0 h";
  return `${Number.isInteger(num) ? num : num.toFixed(1)} h`;
}

export function getInitials(name?: string | null): string {
  if (!name) return "??";
  return name
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function calcDayDurationHours(day?: DaySchedule): number {
  if (!day?.isAvailable || !day.startTime || !day.endTime) return 0;
  const [sh, sm] = day.startTime.split(":").map(Number);
  const [eh, em] = day.endTime.split(":").map(Number);
  if ([sh, sm, eh, em].some((n) => !Number.isFinite(n))) return 0;
  let mins = eh * 60 + em - (sh * 60 + sm);
  if (mins <= 0) mins += 24 * 60;
  return Math.round((mins / 60) * 10) / 10;
}

export function getWeeklyHeatmap(schedule?: UserSchedule) {
  let totalHours = 0;
  let activeDays = 0;
  const days = DAYS_OF_WEEK.map((d) => {
    const entry = schedule?.[d.key];
    const hours = calcDayDurationHours(entry);
    const active = Boolean(entry?.isAvailable);
    if (active) {
      activeDays += 1;
      totalHours += hours;
    }
    return {
      key: d.key,
      label: d.label,
      short: d.short,
      initial: d.initial,
      active,
      hours,
      range:
        active && entry?.startTime && entry?.endTime
          ? `${entry.startTime} - ${entry.endTime}`
          : "Franco",
    };
  });
  return {
    days,
    activeDays,
    totalHours: Math.round(totalHours * 10) / 10,
  };
}

export function computeStaffStats(
  employees: UserType[],
  todayAttendance?: TodayAttendanceStats | null
) {
  const activeEmployees = employees.filter((e) => e.isActive !== false);
  const onShiftCount = employees.filter(
    (e) => e.attendance?.currentStatus === "checked-in" && e.isActive !== false
  ).length;
  const onBreakCount = employees.filter(
    (e) => e.attendance?.currentStatus === "break" && e.isActive !== false
  ).length;

  const monthHours = employees.reduce(
    (sum, e) => sum + Number(e.attendance?.thisMonth?.totalHours ?? 0),
    0
  );

  const employeesWithRates = employees.filter(
    (e) => Number(e.hourlyRate ?? 0) > 0
  );
  const hasRealRates = employeesWithRates.length > 0;
  const estimatedRealCost = hasRealRates
    ? employeesWithRates.reduce(
        (sum, e) =>
          sum +
          Number(e.hourlyRate ?? 0) *
            Number(e.attendance?.thisMonth?.totalHours ?? 0),
        0
      )
    : null;

  const byRole: Record<string, number> = {};
  for (const emp of employees) {
    const r = emp.role || "waiter";
    byRole[r] = (byRole[r] || 0) + 1;
  }

  return {
    total: employees.length,
    active: activeEmployees.length,
    onShift: onShiftCount,
    onBreak: onBreakCount,
    monthHours: Math.round(monthHours * 10) / 10,
    todayHours: Number(todayAttendance?.totalHours ?? 0),
    todayPresent: Number(todayAttendance?.present ?? 0),
    todayLate: Number(todayAttendance?.late ?? 0),
    hasRealRates,
    estimatedRealCost,
    rolesCount: Object.keys(byRole).length,
    byRole,
  };
}

export function getElapsedTimeLabel(iso?: string | null): string | null {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return null;
  const diffMs = Math.max(0, Date.now() - t);
  const h = Math.floor(diffMs / 3_600_000);
  const m = Math.floor((diffMs % 3_600_000) / 60_000);
  return `${h}h ${m}m`;
}
