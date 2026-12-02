"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  Calendar,
  Clock,
  Users,
  MapPin,
  UtensilsCrossed,
  RotateCcw,
} from "lucide-react";
import type { CreatedReservationInfo, PreferredZone } from "@/hooks/useReservationLogic";
import type { GuestDietaryEntry } from "@/lib/types/reservation";
import styles from "../Reservas.module.css";

interface NewReservationSuccessProps {
  date: string;
  time: string;
  guests: number;
  preferredZone: PreferredZone;
  customerName: string;
  createdReservation?: CreatedReservationInfo | null;
  guestDietaryRestrictions?: GuestDietaryEntry[];
  onReset: () => void;
}

const ZONE_LABELS: Record<string, string> = {
  indoor: "Salón Interior",
  outdoor: "Terraza Exterior",
  bar: "Barra VIP",
};

export function NewReservationSuccess({
  date,
  time,
  guests,
  preferredZone,
  customerName,
  createdReservation,
  guestDietaryRestrictions = [],
  onReset,
}: NewReservationSuccessProps) {
  const formattedDate = date
    ? new Date(`${date}T12:00:00`).toLocaleDateString("es-AR", {
        weekday: "long",
        day: "numeric",
        month: "long",
      })
    : "";

  const formattedTime = time
    ? new Date(time).toLocaleTimeString("es-AR", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
    : "";

  const guestsWithRestrictions = Array.isArray(guestDietaryRestrictions)
    ? guestDietaryRestrictions.filter(
        (g) => Array.isArray(g?.restrictions) && g.restrictions.length > 0
      ).length
    : 0;

  const zoneText =
    ZONE_LABELS[createdReservation?.tableLocation ?? preferredZone] ??
    "Salón Interior";

  return (
    <div className={styles.successWrap}>
      <motion.div
        className={styles.successPass}
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <div className={styles.successIconCircle}>
          <CheckCircle2 size={36} />
        </div>

        <h2 className={styles.successTitle}>¡Mesa confirmada!</h2>
        <p className={styles.successSub}>
          Te esperamos en Nebula{customerName ? `, ${customerName}` : ""}. Tu lugar ya está reservado.
        </p>

        <div className={styles.successDetailsCard}>
          <div className={styles.vipRow}>
            <span className={styles.vipRowLabel}>
              <Calendar size={15} className="text-[#F0B429]" />
              Fecha
            </span>
            <span className={styles.vipRowValue}>{formattedDate}</span>
          </div>

          <div className={styles.vipRow}>
            <span className={styles.vipRowLabel}>
              <Clock size={15} className="text-[#F0B429]" />
              Horario
            </span>
            <span className={styles.vipRowValue}>{formattedTime} hs</span>
          </div>

          <div className={styles.vipRow}>
            <span className={styles.vipRowLabel}>
              <Users size={15} className="text-[#F0B429]" />
              Comensales
            </span>
            <span className={styles.vipRowValue}>
              {guests} {guests === 1 ? "persona" : "personas"}
            </span>
          </div>

          <div className={styles.vipRow} style={{ borderBottom: "none", paddingBottom: 0 }}>
            <span className={styles.vipRowLabel}>
              <MapPin size={15} className="text-[#F0B429]" />
              Ubicación
            </span>
            <span className={styles.vipRowValue}>
              {createdReservation?.tableNumber
                ? `Mesa #${createdReservation.tableNumber} · ${zoneText}`
                : zoneText}
            </span>
          </div>

          {guestsWithRestrictions > 0 && (
            <div className="pt-2 border-t border-white/10 text-xs text-[#F0B429]">
              Se registraron preferencias alimentarias para {guestsWithRestrictions}{" "}
              invitado{guestsWithRestrictions > 1 ? "s" : ""}.
            </div>
          )}
        </div>

        <div className={styles.successActions}>
          <Link href="/cliente/carta" className={styles.primaryLinkBtn}>
            <UtensilsCrossed size={16} />
            <span>Explorar la Carta</span>
          </Link>

          <button type="button" onClick={onReset} className={styles.secondaryBtn}>
            <RotateCcw size={15} />
            <span>Hacer otra reserva</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
