"use client";

import { memo, useEffect, useState } from "react";
import Link from "next/link";
import { Clock, GlassWater, MapPin, Phone } from "lucide-react";
import { getWebShowcase } from "@/lib/api/bartender";
import type { WebShowcaseDTO } from "@/lib/types/api";
import ui from "../../../app/cliente/cliente-ui.module.css";

function Footer() {
  const [showcase, setShowcase] = useState<WebShowcaseDTO | null>(null);
  const currentYear = 2026;

  useEffect(() => {
    let active = true;
    getWebShowcase()
      .then((data) => {
        if (active && data) setShowcase(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const venueName = showcase?.business?.name || "Nebula";
  const address = showcase?.business?.address || "";
  const phone = showcase?.business?.phone || "";
  const scheduleSummary =
    showcase?.webSchedule?.scheduleSummary ||
    showcase?.business?.openingHours ||
    "Mar a Jue: 18:00 - 02:00 | Vie y Sáb: 18:00 - 04:00";

  return (
    <footer className={ui.footer} role="contentinfo">
      <div className={ui.footerContainer}>
        <div className={ui.footerContent}>
          <div className={ui.footerBrand}>
            <div className={ui.footerLogo}>
              <GlassWater className={ui.footerLogoIcon} aria-hidden="true" />
              <span className={ui.footerLogoText}>{venueName}</span>
            </div>
            <p className={ui.footerDescription}>
              Coctelería de autor y cocina de fuegos en un ambiente cálido pensado para disfrutar sin prisa.
            </p>
          </div>

          <div className={ui.footerSection}>
            <h4 className={ui.footerSectionTitle}>Navegación</h4>
            <nav className={ui.footerLinks} aria-label="Navegación del footer">
              <Link href="/cliente/carta" className={ui.footerLink}>Carta</Link>
              <Link href="/cliente/pedido" className={ui.footerLink}>Mi pedido</Link>
              <Link href="/cliente/ruleta" className={ui.footerLink}>Ruleta</Link>
              <Link href="/cliente/reservas" className={ui.footerLink}>Reservas</Link>
              <Link href="/cliente/cuenta" className={ui.footerLink}>Mi cuenta</Link>
              <Link href="/cliente/descargar" className={ui.footerLink}>App móvil</Link>
            </nav>
          </div>

          {(address || phone) && (
            <div className={ui.footerSection}>
              <h4 className={ui.footerSectionTitle}>Contacto</h4>
              <div className={ui.footerContact}>
                {address && (
                  <div className={ui.footerContactItem}>
                    <MapPin className={ui.footerContactIcon} aria-hidden="true" />
                    <span>{address}</span>
                  </div>
                )}
                {phone && (
                  <div className={ui.footerContactItem}>
                    <Phone className={ui.footerContactIcon} aria-hidden="true" />
                    <span>{phone}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className={ui.footerSection}>
            <h4 className={ui.footerSectionTitle}>Horarios</h4>
            <div className={ui.footerHours}>
              <div className={ui.footerHoursItem}>
                <Clock className={ui.footerHoursIcon} aria-hidden="true" />
                <div>
                  <span className={ui.footerHoursLabel}>Servicio</span>
                  <span className={ui.footerHoursTime}>{scheduleSummary}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className={ui.footerBottom}>
          <div className={ui.footerCopyright}>
            <p>© {currentYear} {venueName}. Todos los derechos reservados.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default memo(Footer);
