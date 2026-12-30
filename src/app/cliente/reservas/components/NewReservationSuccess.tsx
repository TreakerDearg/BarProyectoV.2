"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  CalendarPlus,
  Check,
  CheckCircle2,
  Loader2,
  RotateCcw,
  UtensilsCrossed,
} from "lucide-react";
import type { CreatedReservationInfo, PreferredZone } from "@/hooks/useReservationLogic";
import type { GuestDietaryEntry } from "@/lib/types/reservation";
import styles from "../Reservas.module.css";

interface NewReservationSuccessProps {
  date: string;
  time: string;
  endTime?: string;
  guests: number;
  preferredZone: PreferredZone;
  customerName: string;
  occasion?: string;
  createdReservation?: CreatedReservationInfo | null;
  guestDietaryRestrictions?: GuestDietaryEntry[];
  onReset: () => void;
}

const ZONE_LABELS: Record<string, string> = {
  indoor: "Salón Interior",
  outdoor: "Terraza Exterior",
  bar: "Barra VIP",
};

function toIcsUtc(dateIso: string): string {
  const d = new Date(dateIso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

function downloadCalendarFile(params: {
  code: string;
  startIso: string;
  endIso?: string;
  guests: number;
  location: string;
  customerName: string;
}) {
  const startUtc = toIcsUtc(params.startIso);
  if (!startUtc) return;
  const fallbackEnd = new Date(new Date(params.startIso).getTime() + 90 * 60 * 1000).toISOString();
  const endUtc = toIcsUtc(params.endIso || fallbackEnd);

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Nebula Restobar//Reservas//ES",
    "BEGIN:VEVENT",
    `UID:nebula-res-${params.code}@nebula`,
    `DTSTAMP:${toIcsUtc(new Date().toISOString())}`,
    `DTSTART:${startUtc}`,
    `DTEND:${endUtc}`,
    `SUMMARY:Reserva Nebula (${params.guests} ${params.guests === 1 ? "persona" : "personas"})`,
    `DESCRIPTION:Reserva #${params.code} a nombre de ${params.customerName || "Invitado"}.`,
    `LOCATION:Nebula - ${params.location}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `reserva-nebula-${params.code.toLowerCase()}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function NewReservationSuccess({
  date,
  time,
  endTime,
  guests,
  preferredZone,
  customerName,
  occasion,
  createdReservation,
  guestDietaryRestrictions = [],
  onReset,
}: NewReservationSuccessProps) {
  const reduceMotion = useReducedMotion();
  const [stage, setStage] = useState<"confirming" | "ready">(
    reduceMotion ? "ready" : "confirming"
  );

  useEffect(() => {
    if (reduceMotion) {
      setStage("ready");
      return;
    }
    const timer = window.setTimeout(() => setStage("ready"), 1050);
    return () => window.clearTimeout(timer);
  }, [reduceMotion]);

  const formattedDate = date
    ? new Date(`${date}T12:00:00`).toLocaleDateString("es-AR", {
        weekday: "long",
        day: "numeric",
        month: "long",
      })
    : "";

  const fmtTime = (iso?: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleTimeString("es-AR", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  };

  const timeRange = endTime ? `${fmtTime(time)} - ${fmtTime(endTime)} hs` : `${fmtTime(time)} hs`;

  const guestsWithRestrictions = Array.isArray(guestDietaryRestrictions)
    ? guestDietaryRestrictions.filter(
        (g) => Array.isArray(g?.restrictions) && g.restrictions.length > 0
      ).length
    : 0;

  const zoneText =
    ZONE_LABELS[createdReservation?.tableLocation ?? preferredZone] ??
    "Salón Interior";
  const locationLabel = createdReservation?.tableNumber
    ? `Mesa #${createdReservation.tableNumber} · ${zoneText}`
    : zoneText;

  const reservationCode = createdReservation?.id
    ? createdReservation.id.slice(-6).toUpperCase()
    : "ACTIVA";

  return (
    <div className={styles.successWrap}>
      <AnimatePresence mode="wait">
        {stage === "confirming" ? (
          <motion.div
            key="confirming"
            className={styles.confirmingCard}
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
          >
            <div className={styles.confirmingHeader}>
              <span>Nebula Salón y Barra</span>
              <span>En curso</span>
            </div>

            <div className={styles.confirmingCenter}>
              <div className={styles.confirmingRing} aria-hidden="true">
                <Loader2 size={26} className="animate-spin" />
              </div>
              <h2 className={styles.confirmingTitle}>Confirmando tu mesa...</h2>
              <p className={styles.confirmingSub}>
                Emitiendo tu pase para {zoneText}.
              </p>
            </div>

            <div className={styles.progressTrack} aria-hidden="true">
              <motion.div
                className={styles.progressFill}
                initial={{ scaleX: 0.14 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.95, ease: [0.23, 1, 0.32, 1] }}
              />
            </div>

            <ul className={styles.confirmingSteps}>
              <li className={styles.confirmingStep}>
                <CheckCircle2 size={14} aria-hidden="true" />
                <span>Mesa y horario reservados</span>
              </li>
              <li className={styles.confirmingStep}>
                <CheckCircle2 size={14} aria-hidden="true" />
                <span>Preparando pase digital</span>
              </li>
            </ul>
          </motion.div>
        ) : (
          <motion.div
            key="ready"
            className={styles.splitSuccessCard}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.36, ease: [0.23, 1, 0.32, 1] }}
          >
            {/* Columna izquierda: sello y bienvenida */}
            <div className={styles.successLeftPane}>
              <motion.div
                className={styles.stampWrap}
                initial={reduceMotion ? undefined : { scale: 0.78, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.38, delay: 0.08, ease: [0.23, 1, 0.32, 1] }}
                aria-hidden="true"
              >
                <Check size={36} strokeWidth={2.7} />
              </motion.div>

              <span className={styles.stampBadge}>
                <CheckCircle2 size={12} aria-hidden="true" />
                Confirmada
              </span>

              <h2 className={styles.successTitle}>¡Te esperamos!</h2>
              <p className={styles.successSub}>
                {customerName
                  ? `${customerName}, tu mesa ya quedó registrada en nuestro salón.`
                  : "Tu mesa ya quedó registrada en nuestro salón."}
              </p>
            </div>

            {/* Columna derecha: boleto crema dentado */}
            <div className={styles.successRightPane}>
              <div className={styles.creamTicket}>
                <div className={styles.ticketHead}>
                  <div>
                    <p className={styles.ticketBrand}>Pase de Reserva</p>
                    <p className={styles.ticketCode}>#{reservationCode}</p>
                  </div>
                  <span className={styles.ticketStatusChip}>CONFIRMADA</span>
                </div>

                <div className={styles.ticketRows}>
                  <div className={styles.ticketRow}>
                    <span className={styles.ticketRowLabel}>Fecha</span>
                    <span className={styles.ticketRowValue}>{formattedDate}</span>
                  </div>
                  <div className={styles.ticketRow}>
                    <span className={styles.ticketRowLabel}>Horario</span>
                    <span className={styles.ticketRowValue}>{timeRange}</span>
                  </div>
                  <div className={styles.ticketRow}>
                    <span className={styles.ticketRowLabel}>Comensales</span>
                    <span className={styles.ticketRowValue}>
                      {guests} {guests === 1 ? "persona" : "personas"}
                    </span>
                  </div>
                  <div className={styles.ticketRow}>
                    <span className={styles.ticketRowLabel}>Ubicación</span>
                    <span className={styles.ticketRowValue}>{locationLabel}</span>
                  </div>
                  {occasion && (
                    <div className={styles.ticketRow}>
                      <span className={styles.ticketRowLabel}>Ocasión</span>
                      <span className={styles.ticketRowValue}>{occasion}</span>
                    </div>
                  )}
                </div>

                {guestsWithRestrictions > 0 ? (
                  <p className={styles.ticketFooterNote}>
                    Avisamos a cocina y barra sobre preferencias de {guestsWithRestrictions}{" "}
                    invitado{guestsWithRestrictions > 1 ? "s" : ""}.
                  </p>
                ) : (
                  <p className={styles.ticketFooterNote}>
                    Presentá este código al llegar. Tolerancia de 15 min.
                  </p>
                )}
              </div>

              <div className={styles.successActions}>
                <Link href="/cliente/carta" className={styles.primaryLinkBtn}>
                  <UtensilsCrossed size={16} aria-hidden="true" />
                  <span>Explorar la carta</span>
                </Link>

                <div className={styles.secondaryBtnRow}>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCalendarFile({
                        code: reservationCode,
                        startIso: time,
                        endIso: endTime,
                        guests,
                        location: locationLabel,
                        customerName,
                      })
                    }
                    className={styles.secondaryBtn}
                  >
                    <CalendarPlus size={14} aria-hidden="true" />
                    <span>Calendario</span>
                  </button>

                  <button
                    type="button"
                    onClick={onReset}
                    className={styles.secondaryBtn}
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    <span>Otra reserva</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
