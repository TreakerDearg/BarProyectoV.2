"use client";

import Link from "next/link";
import { ArrowRight, Calendar, Clock, MapPin, MessageSquare, UtensilsCrossed } from "lucide-react";
import type { WebScheduleDTO, WebShowcaseDTO } from "@/lib/types/api";
import styles from "./CTAFinal.module.css";

interface CTAFinalProps {
  business?: WebShowcaseDTO["business"];
  webSchedule?: WebScheduleDTO | null;
}

export function CTAFinal({ business, webSchedule }: CTAFinalProps) {
  const venueName = business?.name || "Nebula";
  const scheduleSummary =
    webSchedule?.scheduleSummary ||
    business?.openingHours ||
    "Mar a Jue: 18:00 - 02:00 | Vie y Sáb: 18:00 - 04:00";
  const address = business?.address || "";
  const addressNote = webSchedule?.addressNote || "";
  const whatsappPhone = (webSchedule?.whatsappPhone || business?.phone || "").replace(
    /[^\d]/g,
    ""
  );
  const whatsappLabel = webSchedule?.whatsappLabel || "WhatsApp barra";

  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <div className={styles.card}>
          <div className={styles.main}>
            <h2 className={styles.title}>Ven a vivir la noche en {venueName}</h2>
            <p className={styles.description}>
              Una cena de fuegos y tapas, una ronda de cócteles frente a la barra o
              una reserva tranquila en el salón. Tu mesa está lista.
            </p>
            <div className={styles.buttons}>
              <Link href="/cliente/carta" className={styles.primaryBtn}>
                <UtensilsCrossed size={16} aria-hidden="true" />
                <span>Explorar menú y pedir</span>
              </Link>
              <Link href="/cliente/reservas" className={styles.secondaryBtn}>
                <Calendar size={16} aria-hidden="true" />
                <span>Reservar mesa</span>
              </Link>
            </div>
          </div>

          <div className={styles.infoBar}>
            <div className={styles.infoItem}>
              <Clock size={15} className={styles.infoIcon} aria-hidden="true" />
              <div>
                <span className={styles.infoLabel}>Horarios de servicio</span>
                <span className={styles.infoValue}>{scheduleSummary}</span>
              </div>
            </div>

            {address && (
              <div className={styles.infoItem}>
                <MapPin size={15} className={styles.infoIcon} aria-hidden="true" />
                <div>
                  <span className={styles.infoLabel}>Ubicación</span>
                  <span className={styles.infoValue}>
                    {address}
                    {addressNote ? ` · ${addressNote}` : ""}
                  </span>
                </div>
              </div>
            )}

            {whatsappPhone && (
              <div className={styles.infoItem}>
                <MessageSquare size={15} className={styles.infoIcon} aria-hidden="true" />
                <div>
                  <span className={styles.infoLabel}>Atención directa</span>
                  <a
                    href={`https://wa.me/${whatsappPhone}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.whatsappLink}
                  >
                    <span>{whatsappLabel}</span>
                    <ArrowRight size={12} aria-hidden="true" />
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
