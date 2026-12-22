import type { Table, TableReservationRef } from "../types/table";

export type TableVisualKey =
  | "available"
  | "occupied_empty"
  | "occupied_consuming"
  | "occupied_partial"
  | "occupied_paid"
  | "reserved"
  | "maintenance";

export interface TableVisualMeta {
  key: TableVisualKey;
  label: string;
  shortLabel: string;
  badgeClass: string;
  cardClass: string;
  dotColor: string;
}

const LOCATION_LABELS: Record<string, string> = {
  indoor: "Salón",
  outdoor: "Terraza",
  bar: "Barra",
};

const LOCATION_FULL_LABELS: Record<string, string> = {
  indoor: "Salón interior",
  outdoor: "Terraza",
  bar: "Barra",
};

export function getZoneLabel(location?: string, full = false): string {
  if (!location) return "Salón";
  return (full ? LOCATION_FULL_LABELS[location] : LOCATION_LABELS[location]) || "Salón";
}

export function formatCurrency(value: number): string {
  const num = Number(value || 0);
  return `$${num.toLocaleString("es-AR", {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatOpenDuration(openedAt?: string | null, nowMs = Date.now()): string {
  if (!openedAt) return "";
  const ms = new Date(openedAt).getTime();
  if (Number.isNaN(ms)) return "";
  const mins = Math.max(0, Math.floor((nowMs - ms) / 60_000));
  if (mins >= 24 * 60) {
    return "> 24h";
  }
  if (mins >= 60) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }
  return `${mins}m`;
}

export function formatMaintenanceRemaining(until?: string | null, nowMs = Date.now()): string {
  if (!until) return "En limpieza";
  const target = new Date(until).getTime();
  if (Number.isNaN(target)) return "En limpieza";
  const diffMin = Math.max(1, Math.ceil((target - nowMs) / 60_000));
  return `${diffMin}m restantes`;
}

export function getReservationInfo(table: Table): {
  id: string | null;
  customerName: string | null;
  customerPhone: string | null;
  guests: number | null;
  startTime: string | null;
  endTime: string | null;
  isVIP: boolean;
  notes: string | null;
  status: string | null;
} {
  const raw = table.currentReservation;
  if (!raw) {
    return {
      id: null,
      customerName: null,
      customerPhone: null,
      guests: null,
      startTime: table.reservationStart || null,
      endTime: table.reservationEnd || null,
      isVIP: false,
      notes: null,
      status: null,
    };
  }

  if (typeof raw === "string") {
    return {
      id: raw,
      customerName: null,
      customerPhone: null,
      guests: null,
      startTime: table.reservationStart || null,
      endTime: table.reservationEnd || null,
      isVIP: false,
      notes: null,
      status: "confirmed",
    };
  }

  const ref = raw as TableReservationRef;
  return {
    id: ref._id || null,
    customerName: ref.customerName || null,
    customerPhone: ref.customerPhone || null,
    guests: ref.guests ?? null,
    startTime: ref.startTime || table.reservationStart || null,
    endTime: ref.endTime || table.reservationEnd || null,
    isVIP: Boolean(ref.isVIP),
    notes: ref.notes || null,
    status: ref.status || "confirmed",
  };
}

export function getTableFinancials(table: Table) {
  const totalAmount =
    table.totalAmount ??
    (table.orders?.reduce((s, o) => s + Number(o.total || 0), 0) ?? 0);
  const totalItems =
    table.totalItems ??
    (table.orders?.length || 0);
  const totalPaid = table.totalPaid ?? table.totalPayments ?? 0;
  const balanceDue =
    table.balanceDue !== undefined
      ? table.balanceDue
      : Math.max(0, totalAmount - totalPaid);

  return { totalAmount, totalItems, totalPaid, balanceDue };
}

export function resolveTableVisualState(table: Table): TableVisualMeta {
  const { totalAmount, totalPaid, balanceDue } = getTableFinancials(table);

  let key: TableVisualKey = "available";
  if (table.status === "available") key = "available";
  else if (table.status === "reserved") key = "reserved";
  else if (table.status === "maintenance") key = "maintenance";
  else if (table.status === "occupied") {
    if (totalAmount === 0) key = "occupied_empty";
    else if (balanceDue > 0.01 && totalPaid > 0) key = "occupied_partial";
    else if (balanceDue <= 0.01 && totalAmount > 0) key = "occupied_paid";
    else key = "occupied_consuming";
  }

  switch (key) {
    case "available":
      return {
        key,
        label: "Disponible",
        shortLabel: "Libre",
        badgeClass:
          "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]",
        cardClass:
          "border-[var(--dash-border)] bg-[var(--dash-surface)] hover:border-[var(--dash-success-border)]",
        dotColor: "var(--dash-success)",
      };
    case "occupied_empty":
      return {
        key,
        label: "Abierta sin consumo",
        shortLabel: "Abierta",
        badgeClass:
          "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]",
        cardClass:
          "border-[var(--dash-gold-border)] bg-[var(--dash-surface)]",
        dotColor: "var(--dash-gold)",
      };
    case "occupied_consuming":
      return {
        key,
        label: "En consumo",
        shortLabel: "En consumo",
        badgeClass:
          "border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)]",
        cardClass:
          "border-[var(--dash-warning-border)] bg-[var(--dash-surface)]",
        dotColor: "var(--dash-warning)",
      };
    case "occupied_partial":
      return {
        key,
        label: "Pago parcial",
        shortLabel: "Parcial",
        badgeClass:
          "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]",
        cardClass:
          "border-[var(--dash-accent-border)] bg-[var(--dash-surface)]",
        dotColor: "var(--dash-accent)",
      };
    case "occupied_paid":
      return {
        key,
        label: "Cuenta pagada",
        shortLabel: "Pagada",
        badgeClass:
          "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]",
        cardClass:
          "border-[var(--dash-success-border)] bg-[var(--dash-surface)]",
        dotColor: "var(--dash-success)",
      };
    case "reserved":
      return {
        key,
        label: "Reservada",
        shortLabel: "Reservada",
        badgeClass:
          "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]",
        cardClass:
          "border-[var(--dash-accent-border)] bg-[var(--dash-surface)]",
        dotColor: "var(--dash-accent)",
      };
    case "maintenance":
      return {
        key,
        label: "En limpieza",
        shortLabel: "Limpieza",
        badgeClass:
          "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]",
        cardClass:
          "border-[var(--dash-danger-border)] bg-[var(--dash-surface-subtle)]",
        dotColor: "var(--dash-danger)",
      };
  }
}

export function getSpatialCoordinates(table: Table): { x: number; y: number } {
  if (
    typeof table.x === "number" &&
    typeof table.y === "number" &&
    !Number.isNaN(table.x) &&
    !Number.isNaN(table.y) &&
    (table.x > 0 || table.y > 0)
  ) {
    return {
      x: Math.max(8, Math.min(92, table.x)),
      y: Math.max(8, Math.min(90, table.y)),
    };
  }

  const num = Math.max(1, table.number || 1);
  const index = num - 1;
  const cols = 5;
  const col = index % cols;
  const row = Math.floor(index / cols);
  let baseX = 14 + col * 18;
  let baseY = 20 + row * 22;

  if (table.location === "bar") {
    baseY = 78;
    baseX = 18 + (index % 4) * 22;
  } else if (table.location === "outdoor") {
    baseX = Math.min(88, 48 + (col % 3) * 18);
  }

  return {
    x: Math.max(8, Math.min(92, baseX)),
    y: Math.max(10, Math.min(90, baseY)),
  };
}
