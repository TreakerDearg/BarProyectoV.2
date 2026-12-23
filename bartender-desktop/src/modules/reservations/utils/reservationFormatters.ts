import { format } from "date-fns";
import { es } from "date-fns/locale";
import type {
  Reservation,
  ReservationStatus,
  ReservationTableRef,
} from "../types/reservation";

const ZONE_LABELS: Record<string, string> = {
  indoor: "Salón",
  outdoor: "Terraza",
  bar: "Barra",
  vip: "VIP",
};

export function getReservationId(r: Pick<Reservation, "_id" | "id">): string {
  return r._id || r.id || "";
}

export function getReservationTableRef(r: Reservation): ReservationTableRef | null {
  if (r.table && typeof r.table === "object" && r.table.number !== undefined) {
    return r.table;
  }
  if (r.tableId && typeof r.tableId === "object" && r.tableId.number !== undefined) {
    return r.tableId;
  }
  return null;
}

export function getReservationTableId(r: Reservation): string | null {
  const ref = getReservationTableRef(r);
  if (ref) return ref._id || ref.id || null;
  if (typeof r.tableId === "string" && r.tableId) return r.tableId;
  return null;
}

export function getZoneLabel(loc?: string | null): string {
  if (!loc) return "Salón";
  return ZONE_LABELS[loc.toLowerCase()] || "Salón";
}

export function getReservationTableLabel(r: Reservation, withZone = true): string {
  const ref = getReservationTableRef(r);
  if (ref && ref.number != null) {
    const padded = String(ref.number).padStart(2, "0");
    return withZone ? `Mesa ${padded} · ${getZoneLabel(ref.location)}` : `Mesa ${padded}`;
  }
  if (typeof r.tableId === "string" && r.tableId) {
    return "Mesa asignada";
  }
  return "Sin mesa";
}

export function formatPersonName(name?: string): string {
  if (!name) return "Cliente";
  const trimmed = name.trim();
  if (!trimmed) return "Cliente";
  const isAllUpper = trimmed === trimmed.toUpperCase();
  const isAllLower = trimmed === trimmed.toLowerCase();
  if (!isAllUpper && !isAllLower) return trimmed;
  return trimmed
    .toLowerCase()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function formatReservationHour(iso?: string | null): string {
  if (!iso) return "--:--";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "--:--";
  return format(d, "HH:mm 'hs'", { locale: es });
}

export function formatReservationShortDate(iso?: string | null): string {
  if (!iso) return "---";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "---";
  const formatted = format(d, "EEE d MMM", { locale: es });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatReservationFullDate(iso?: string | null): string {
  if (!iso) return "Sin fecha";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Sin fecha";
  const formatted = format(d, "EEEE dd 'de' MMMM", { locale: es });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

/** Convierte ISO o Date a formato local "yyyy-MM-dd'T'HH:mm" sin desfase UTC */
export function toLocalDateTimeInput(value?: string | Date | null): string {
  if (!value) return "";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return format(d, "yyyy-MM-dd'T'HH:mm");
}

export function addHoursToLocalInput(localStr: string, hours: number): string {
  if (!localStr) return "";
  const base = new Date(localStr);
  if (Number.isNaN(base.getTime())) return "";
  const target = new Date(base.getTime() + hours * 3_600_000);
  return format(target, "yyyy-MM-dd'T'HH:mm");
}

export const RESERVATION_STATUS_META: Record<
  ReservationStatus,
  { label: string; badgeClass: string; dotColor: string }
> = {
  pending: {
    label: "Por confirmar",
    badgeClass:
      "border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)]",
    dotColor: "var(--dash-warning)",
  },
  confirmed: {
    label: "Confirmada",
    badgeClass:
      "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]",
    dotColor: "var(--dash-gold)",
  },
  seated: {
    label: "En mesa",
    badgeClass:
      "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]",
    dotColor: "var(--dash-success)",
  },
  completed: {
    label: "Finalizada",
    badgeClass:
      "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]",
    dotColor: "var(--dash-text-muted)",
  },
  "no-show": {
    label: "No asistió",
    badgeClass:
      "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]",
    dotColor: "var(--dash-danger)",
  },
  cancelled: {
    label: "Cancelada",
    badgeClass:
      "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]",
    dotColor: "var(--dash-danger)",
  },
};
