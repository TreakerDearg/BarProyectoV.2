import { format } from "date-fns";
import { es } from "date-fns/locale";
import type { ReservationStatus } from "../types/reservation";

export type ArrivalUrgency =
  | "imminent"
  | "upcoming"
  | "grace"
  | "late"
  | "expired"
  | "none";

export interface ArrivalTiming {
  urgency: ArrivalUrgency;
  label: string;
  delayMinutes: number;
  isExpired: boolean;
}

function formatCompactMinutes(absMinutes: number): string {
  if (absMinutes >= 60) {
    const h = Math.floor(absMinutes / 60);
    const m = absMinutes % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }
  return `${absMinutes} min`;
}

export function getReservationArrivalTiming(
  startTimeIso?: string | null,
  status?: ReservationStatus,
  nowMs = Date.now()
): ArrivalTiming {
  if (!startTimeIso || (status !== "pending" && status !== "confirmed")) {
    return { urgency: "none", label: "", delayMinutes: 0, isExpired: false };
  }

  const start = new Date(startTimeIso);
  if (Number.isNaN(start.getTime())) {
    return { urgency: "none", label: "", delayMinutes: 0, isExpired: false };
  }

  const diffMin = Math.floor((start.getTime() - nowMs) / 60_000);

  // Pasó más de 6 horas desde la hora reservada: vencida de turno anterior
  if (diffMin < -360) {
    const dateLabel = format(start, "d MMM", { locale: es });
    return {
      urgency: "expired",
      label: `Vencida · ${dateLabel}`,
      delayMinutes: Math.abs(diffMin),
      isExpired: true,
    };
  }

  // Retraso real operativo (entre 15m y 6h)
  if (diffMin <= -15) {
    const minsLate = Math.abs(diffMin);
    return {
      urgency: "late",
      label: `Atrasada +${formatCompactMinutes(minsLate)}`,
      delayMinutes: minsLate,
      isExpired: false,
    };
  }

  // Tolerancia de espera (0 a 15 min)
  if (diffMin < 0) {
    return {
      urgency: "grace",
      label: `Espera ${Math.abs(diffMin)} min`,
      delayMinutes: Math.abs(diffMin),
      isExpired: false,
    };
  }

  if (diffMin === 0) {
    return { urgency: "imminent", label: "Llega ahora", delayMinutes: 0, isExpired: false };
  }

  if (diffMin <= 20) {
    return {
      urgency: "imminent",
      label: `En ${diffMin} min`,
      delayMinutes: 0,
      isExpired: false,
    };
  }

  return {
    urgency: "upcoming",
    label: `En ${formatCompactMinutes(diffMin)}`,
    delayMinutes: 0,
    isExpired: false,
  };
}
