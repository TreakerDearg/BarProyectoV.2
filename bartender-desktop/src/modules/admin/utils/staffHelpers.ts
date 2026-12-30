import type { DaySchedule, Shift, User as UserType, UserSchedule } from "../types/user";
import type { TodayAttendanceStats } from "../services/attendanceService";
import type { EventCategory, EventColorKey, ShiftSchedule, SpecialEvent } from "../types/tracking";
import type { CSSProperties } from "react";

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

export const SHIFT_LABELS: Record<Shift, { label: string; short: string; hours: string; defaultStart: string; defaultEnd: string }> = {
  morning: { label: "Turno mañana", short: "Diurno", hours: "08:00 a 16:00", defaultStart: "08:00", defaultEnd: "16:00" },
  afternoon: { label: "Turno tarde", short: "Tarde", hours: "16:00 a 00:00", defaultStart: "16:00", defaultEnd: "00:00" },
  night: { label: "Turno noche", short: "Nocturno", hours: "20:00 a 04:00", defaultStart: "20:00", defaultEnd: "04:00" },
  event: { label: "Evento especial", short: "Evento", hours: "Horario variable", defaultStart: "21:00", defaultEnd: "05:00" },
};

export interface ShiftColorStyle {
  label: string;
  pillCls: string;
  barCls: string;
  badgeCls: string;
  dotColor: string;
}

export const SHIFT_COLOR_META: Record<Shift, ShiftColorStyle> = {
  morning: {
    label: "Diurno",
    pillCls: "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]",
    barCls: "bg-[var(--dash-gold)]",
    badgeCls: "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]",
    dotColor: "var(--dash-gold)",
  },
  afternoon: {
    label: "Tarde",
    pillCls: "border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)]",
    barCls: "bg-[var(--dash-warning)]",
    badgeCls: "border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)]",
    dotColor: "var(--dash-warning)",
  },
  night: {
    label: "Nocturno",
    pillCls: "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]",
    barCls: "bg-[var(--dash-accent)]",
    badgeCls: "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]",
    dotColor: "var(--dash-accent)",
  },
  event: {
    label: "Evento",
    pillCls: "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]",
    barCls: "bg-[var(--dash-success)]",
    badgeCls: "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]",
    dotColor: "var(--dash-success)",
  },
};

export function inferDayShiftType(
  day?: DaySchedule,
  fallbackShift?: Shift | null
): Shift | null {
  if (!day?.isAvailable) return null;
  if (
    day.shiftType === "morning" ||
    day.shiftType === "afternoon" ||
    day.shiftType === "night" ||
    day.shiftType === "event"
  ) {
    return day.shiftType;
  }
  if (day.startTime) {
    const [hourStr] = day.startTime.split(":");
    const hour = Number(hourStr);
    if (Number.isFinite(hour)) {
      if (hour >= 18 || hour < 5) return "night";
      if (hour >= 13) return "afternoon";
      return "morning";
    }
  }
  return fallbackShift || "night";
}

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

export type ScheduleSource = "custom" | "shift" | "none";

export function resolveEmployeeWeeklySchedule(
  user: Pick<UserType, "_id" | "shift" | "schedule">,
  shiftSchedules: ShiftSchedule[] = []
): {
  schedule: UserSchedule;
  source: ScheduleSource;
} {
  const custom = user.schedule;
  if (
    custom &&
    DAYS_OF_WEEK.some((d) => Boolean(custom[d.key]?.isAvailable))
  ) {
    return { schedule: custom, source: "custom" };
  }

  // Buscar plantillas activas donde esté asignado o que coincidan con su turno
  const matching = shiftSchedules.filter((s) => {
    if (!s.isActive) return false;
    const assigned = (s.assignedEmployees || []).some((emp) => {
      const id =
        typeof emp === "string"
          ? emp
          : String((emp as { _id?: unknown })._id ?? "");
      return id === user._id;
    });
    if (assigned) return true;
    return Boolean(user.shift && s.shiftType === user.shift);
  });

  if (matching.length > 0) {
    const derived: UserSchedule = {};
    let hasAnyDay = false;
    for (const tpl of matching) {
      const days =
        Array.isArray(tpl.applicableDays) && tpl.applicableDays.length > 0
          ? tpl.applicableDays
          : [];
      for (const dk of days) {
        const key = dk as keyof UserSchedule;
        derived[key] = {
          isAvailable: true,
          shiftType: tpl.shiftType,
          startTime: tpl.startTime || "20:00",
          endTime: tpl.endTime || "04:00",
        };
        hasAnyDay = true;
      }
    }
    if (hasAnyDay) {
      return { schedule: derived, source: "shift" };
    }
  }

  return { schedule: custom || {}, source: "none" };
}

export type SchedulePresetId = "shift" | "mon_fri" | "thu_sun" | "all_off";

export function buildSchedulePreset(
  preset: SchedulePresetId,
  shift: Shift = "night",
  shiftSchedules: ShiftSchedule[] = [],
  userId?: string
): UserSchedule {
  const defaultHours =
    shift === "morning"
      ? { start: "08:00", end: "16:00" }
      : shift === "afternoon"
        ? { start: "16:00", end: "00:00" }
        : { start: "20:00", end: "04:00" };

  if (preset === "shift" && userId) {
    const resolved = resolveEmployeeWeeklySchedule(
      { _id: userId, shift, schedule: undefined },
      shiftSchedules
    );
    if (resolved.source === "shift") {
      return resolved.schedule;
    }
  }

  const out: UserSchedule = {};
  for (const d of DAYS_OF_WEEK) {
    let active = false;
    if (preset === "mon_fri") {
      active = ["monday", "tuesday", "wednesday", "thursday", "friday"].includes(d.key);
    } else if (preset === "thu_sun") {
      active = ["thursday", "friday", "saturday", "sunday"].includes(d.key);
    } else if (preset === "shift") {
      active =
        shift === "morning"
          ? ["monday", "tuesday", "wednesday", "thursday", "friday"].includes(d.key)
          : ["tuesday", "wednesday", "thursday", "friday", "saturday"].includes(d.key);
    }
    out[d.key] = {
      isAvailable: active,
      shiftType: active ? shift : "",
      startTime: defaultHours.start,
      endTime: defaultHours.end,
      breakStart: "",
      breakEnd: "",
    };
  }
  return out;
}

export function getWeeklyHeatmap(
  schedule?: UserSchedule,
  fallbackShift?: Shift | null
) {
  let totalHours = 0;
  let activeDays = 0;
  const typesSet = new Set<Shift>();

  const days = DAYS_OF_WEEK.map((d) => {
    const entry = schedule?.[d.key];
    const hours = calcDayDurationHours(entry);
    const active = Boolean(entry?.isAvailable);
    const shiftType = active ? inferDayShiftType(entry, fallbackShift) : null;
    if (active) {
      activeDays += 1;
      totalHours += hours;
      if (shiftType) typesSet.add(shiftType);
    }
    return {
      key: d.key,
      label: d.label,
      short: d.short,
      initial: d.initial,
      active,
      shiftType,
      shiftLabel: shiftType ? SHIFT_COLOR_META[shiftType].label : "Franco",
      hours,
      range:
        active && entry?.startTime && entry?.endTime
          ? `${entry.startTime} - ${entry.endTime}`
          : "Franco",
    };
  });

  const uniqueTypes = Array.from(typesSet);
  const modeLabel =
    uniqueTypes.length === 0
      ? "Sin horario"
      : uniqueTypes.length > 1
        ? "Mixto"
        : SHIFT_COLOR_META[uniqueTypes[0]].label;

  return {
    days,
    activeDays,
    totalHours: Math.round(totalHours * 10) / 10,
    uniqueTypes,
    modeLabel,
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

/* =========================================================
   FECHAS ESPECIALES POR EVENTOS
========================================================= */

export interface EventColorMeta {
  label: string;
  pillCls: string;
  barCls: string;
  dotColor: string;
  hexPreview: string;
}

export const EVENT_COLOR_META: Record<EventColorKey, EventColorMeta> = {
  violet: {
    label: "Violeta",
    pillCls: "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]",
    barCls: "bg-[var(--dash-accent)]",
    dotColor: "var(--dash-accent)",
    hexPreview: "#A78BFA",
  },
  gold: {
    label: "Dorado",
    pillCls: "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]",
    barCls: "bg-[var(--dash-gold)]",
    dotColor: "var(--dash-gold)",
    hexPreview: "#F0B429",
  },
  cyan: {
    label: "Cian",
    pillCls: "border-[var(--dash-cyan-border)] bg-[var(--dash-cyan-tint)] text-[var(--dash-cyan-text)]",
    barCls: "bg-[var(--dash-cyan)]",
    dotColor: "var(--dash-cyan)",
    hexPreview: "#22D3EE",
  },
  emerald: {
    label: "Verde",
    pillCls: "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]",
    barCls: "bg-[var(--dash-success)]",
    dotColor: "var(--dash-success)",
    hexPreview: "#34D399",
  },
  rose: {
    label: "Rojo",
    pillCls: "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]",
    barCls: "bg-[var(--dash-danger)]",
    dotColor: "var(--dash-danger)",
    hexPreview: "#F87171",
  },
};

export const EVENT_CATEGORY_META: Record<
  EventCategory,
  { label: string; short: string; defaultColor: EventColorKey; description: string }
> = {
  party: {
    label: "Fiesta / DJ",
    short: "Fiesta",
    defaultColor: "violet",
    description: "Noches temáticas, DJ invitado o fechas de alta demanda.",
  },
  holiday: {
    label: "Feriado / Especial hotel",
    short: "Feriado",
    defaultColor: "gold",
    description: "Feriados, vísperas o celebraciones del resto-bar y hotel.",
  },
  private: {
    label: "Privado / Corporativo",
    short: "Privado",
    defaultColor: "cyan",
    description: "Reservas exclusivas, eventos empresariales o bodas.",
  },
  general: {
    label: "Evento general",
    short: "Evento",
    defaultColor: "emerald",
    description: "Fecha especial operativa con horario o dotación distinta.",
  },
};

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function getEventStyle(event: Pick<SpecialEvent, "colorKey" | "customColor" | "category">): {
  className: string;
  style?: CSSProperties;
  dotColor: string;
} {
  const custom = (event.customColor || "").trim();
  if (custom && HEX_COLOR_RE.test(custom)) {
    return {
      className: "border",
      style: {
        borderColor: `${custom}66`,
        backgroundColor: `${custom}22`,
        color: custom,
      },
      dotColor: custom,
    };
  }
  const fallbackKey = EVENT_CATEGORY_META[event.category]?.defaultColor || "emerald";
  const meta = EVENT_COLOR_META[event.colorKey] || EVENT_COLOR_META[fallbackKey];
  return {
    className: `border ${meta.pillCls}`,
    dotColor: meta.dotColor,
  };
}

export function toLocalISODate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getCurrentWeekDateMap(
  referenceDate: Date = new Date()
): Record<keyof UserSchedule, string> {
  const ref = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const day = ref.getDay(); // 0 = Sun, 1 = Mon
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(ref);
  monday.setDate(ref.getDate() + diffToMonday);

  const map = {} as Record<keyof UserSchedule, string>;
  DAYS_OF_WEEK.forEach((d, idx) => {
    const cur = new Date(monday);
    cur.setDate(monday.getDate() + idx);
    map[d.key] = toLocalISODate(cur);
  });
  return map;
}

export function getEventsForDate(
  events: SpecialEvent[] | undefined,
  isoDate: string
): SpecialEvent[] {
  if (!Array.isArray(events) || events.length === 0 || !isoDate) return [];
  return events.filter(
    (ev) => ev.isActive !== false && ev.startDate <= isoDate && ev.endDate >= isoDate
  );
}

export function formatShortEventDate(startDate: string, endDate?: string): string {
  const fmt = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    if (!y || !m || !d) return iso;
    return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`;
  };
  if (!endDate || endDate === startDate) return fmt(startDate);
  return `${fmt(startDate)} al ${fmt(endDate)}`;
}
