import type { DiscountReason, Order } from "../types/discounts";

export function formatCurrency(value: number, decimals = 0): string {
  const num = Number(value || 0);
  return `$${num.toLocaleString("es-AR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatNaturalTitle(text?: string | null): string {
  if (!text) return "";
  const clean = text.trim();
  if (!clean) return "";
  const isAllLower = clean === clean.toLowerCase();
  const isAllUpper = clean === clean.toUpperCase();
  if (!isAllLower && !isAllUpper) return clean;
  return clean
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function formatShortOrderCode(id?: string): string {
  if (!id) return "";
  return `#${id.slice(-4).toUpperCase()}`;
}

export function getOrderTableDisplay(order: Order): string {
  if (order.tableLabel) return order.tableLabel;
  if (typeof order.table === "object" && order.table?.number != null) {
    return `Mesa ${String(order.table.number).padStart(2, "0")}`;
  }
  if (typeof order.table === "string" && order.table && order.table !== "N/A") {
    if (/^\d+$/.test(order.table)) {
      return `Mesa ${order.table.padStart(2, "0")}`;
    }
    return order.table;
  }
  return "Barra";
}

export const DISCOUNT_REASON_META: Record<
  DiscountReason,
  { label: string; description: string }
> = {
  WAIT_TIME: {
    label: "Demora en servicio",
    description: "El cliente esperó más de lo habitual",
  },
  QUALITY_ISSUE: {
    label: "Incidencia en producto",
    description: "El producto no cumplió las expectativas",
  },
  COMP: {
    label: "Cortesía de la casa",
    description: "Atención comercial o invitación",
  },
  EMPLOYEE: {
    label: "Beneficio de personal",
    description: "Descuento interno para equipo",
  },
  OTHER: {
    label: "Otro motivo",
    description: "Ajuste manual especificado en notas",
  },
};

export function getReasonLabel(reason?: string): string {
  if (!reason) return "Otro motivo";
  if (reason in DISCOUNT_REASON_META) {
    return DISCOUNT_REASON_META[reason as DiscountReason].label;
  }
  return reason;
}

export function getOrderStatusLabel(status?: string): string {
  switch (status) {
    case "pending":
      return "Pendiente";
    case "in-progress":
      return "En preparación";
    case "completed":
      return "Servida";
    case "cancelled":
      return "Cancelada";
    default:
      return "Activa";
  }
}

export function getEventTypeMeta(type?: string): {
  label: string;
  badgeClass: string;
} {
  switch (type) {
    case "MULTIPLIER_CHANGE":
      return {
        label: "Multiplicador",
        badgeClass:
          "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]",
      };
    case "PROMOTION_ACTIVATED":
    case "HAPPY_HOUR_STARTED":
      return {
        label: "Promoción",
        badgeClass:
          "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]",
      };
    case "DISCOUNT_APPLIED":
    case "DISCOUNT_APPROVED":
      return {
        label: "Descuento",
        badgeClass:
          "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]",
      };
    case "DISCOUNT_REJECTED":
    case "DISCOUNT_REMOVED":
      return {
        label: "Ajuste",
        badgeClass:
          "border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)]",
      };
    default:
      return {
        label: "Sistema",
        badgeClass:
          "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]",
      };
  }
}
