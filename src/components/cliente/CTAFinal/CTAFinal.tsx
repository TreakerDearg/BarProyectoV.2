"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles, UtensilsCrossed, Calendar, MapPin, Clock, MessageSquare, ArrowRight } from "lucide-react";
import { getWebShowcase } from "@/lib/api/bartender";
import styles from "./CTAFinal.module.css";

export function CTAFinal() {
  const [info, setInfo] = useState({
    scheduleSummary: "Mar a Jue: 18:00 - 02:00 | Vie y Sáb: 18:00 - 04:00",
    address: "Av. Principal 123",
    addressNote: "Valet Parking y Salón Climatizado",
    whatsappPhone: "5491158294412",
    whatsappLabel: "WhatsApp Barra VIP",
  });

  useEffect(() => {
    getWebShowcase()
      .then((showcase) => {
        if (!showcase) return;
        setInfo({
          scheduleSummary: showcase.webSchedule?.scheduleSummary || info.scheduleSummary,
          address: showcase.business?.address || info.address,
          addressNote: showcase.webSchedule?.addressNote || "",
          whatsappPhone: (showcase.webSchedule?.whatsappPhone || showcase.business?.phone || "").replace(/[^\d]/g, ""),
          whatsappLabel: showcase.webSchedule?.whatsappLabel || "WhatsApp Barra VIP",
        });
      })
      .catch(() => { });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className={styles.ctaSection}>
      <div className={styles.container}>
        <div className={styles.ctaCard}>
          <div className={styles.ctaBadge}>
            <Sparkles className="h-3.5 w-3.5 text-[#F0B429]" />
            Experiencia Nocturna Completa
          </div>

          <h2 className={styles.ctaTitle}>
            Vení a Vivir la Noche en Nebula
          </h2>

          <p className={styles.ctaDescription}>
            Una cena íntima de fuegos y tapas, una ronda de cócteles clarificados
            frente a los bartenders o una noche distendida en nuestros boxes VIP.
            Tu mesa está lista.
          </p>

          <div className={styles.ctaButtons}>
            <Link href="/cliente/carta" className={styles.primaryBtn}>
              <UtensilsCrossed className="h-4 w-4" />
              <span>Explorar Menú &amp; Pedir</span>
            </Link>

            <Link href="/cliente/reservas" className={styles.secondaryBtn}>
              <Calendar className="h-4 w-4 text-[#F0B429]" />
              <span>Reservar Mesa</span>
            </Link>
          </div>

          {/* Ficha de Información del Local */}
          <div className={styles.venueInfoBar}>
            <div className={styles.venueInfoItem}>
              <Clock size={15} className="text-[#F0B429]" />
              <div className={styles.venueInfoText}>
                <span className={styles.venueLabel}>Horarios de Servicio</span>
                <span className={styles.venueValue}>{info.scheduleSummary}</span>
              </div>
            </div>

            <div className={styles.venueDivider} />

            <div className={styles.venueInfoItem}>
              <MapPin size={15} className="text-[#F0B429]" />
              <div className={styles.venueInfoText}>
                <span className={styles.venueLabel}>Ubicación</span>
                <span className={styles.venueValue}>
                  {info.address}
                  {info.addressNote ? ` · ${info.addressNote}` : ""}
                </span>
              </div>
            </div>

            {info.whatsappPhone && (
              <>
                <div className={styles.venueDivider} />

                <div className={styles.venueInfoItem}>
                  <MessageSquare size={15} className="text-[#F0B429]" />
                  <div className={styles.venueInfoText}>
                    <span className={styles.venueLabel}>Atención Rápida</span>
                    <a
                      href={`https://wa.me/${info.whatsappPhone}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.whatsappLink}
                    >
                      {info.whatsappLabel} <ArrowRight size={12} />
                    </a>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
