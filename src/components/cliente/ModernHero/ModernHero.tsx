"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Calendar,
  Check,
  ChefHat,
  GlassWater,
  Plus,
  UtensilsCrossed,
} from "lucide-react";
import { useClienteStore } from "@/stores/useClienteStore";
import type { ProductPublicDTO, WebScheduleDTO } from "@/lib/types/api";
import styles from "./ModernHero.module.css";

interface ModernHeroProps {
  spotlight?: ProductPublicDTO | null;
  webSchedule?: WebScheduleDTO | null;
  venueName?: string;
}

function isOpenAtHour(hour: number, openHour: number, closeHour: number): boolean {
  if (openHour === closeHour) return true;
  if (openHour < closeHour) return hour >= openHour && hour < closeHour;
  return hour >= openHour || hour < closeHour;
}

const fmtHour = (h: number) => `${String(h).padStart(2, "0")}:00`;

function fmtPrice(n: number) {
  return n.toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  });
}

function hasValidImage(src?: string | null): src is string {
  return Boolean(src && (src.startsWith("http") || src.startsWith("/")));
}

export function ModernHero({ spotlight, webSchedule, venueName }: ModernHeroProps) {
  const [added, setAdded] = useState(false);
  const addToCart = useClienteStore((s) => s.addToCart);

  const openHour = webSchedule?.openHour ?? 18;
  const closeHour = webSchedule?.closeHour ?? 4;
  const openLabel = webSchedule?.openLabel || "Barra y cocina en servicio";
  const closedLabel = webSchedule?.closedLabel || "Reservas online disponibles";
  const isOpenNow = isOpenAtHour(new Date().getHours(), openHour, closeHour);

  const handleQuickAdd = () => {
    if (!spotlight) return;
    addToCart({
      productId: spotlight.id,
      name: spotlight.name,
      price: spotlight.dynamicPrice ?? spotlight.price,
      notes: "",
      quantity: 1,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };

  const spotlightIsDrink = spotlight?.type === "drink";
  const spotlightImage = hasValidImage(spotlight?.image) ? spotlight.image : null;

  return (
    <section className={styles.hero}>
      <div className={styles.heroBackground} aria-hidden="true" />
      <div className={styles.heroImage} aria-hidden="true" />
      <div className={styles.heroOverlay} aria-hidden="true" />

      <div className={styles.heroGrid}>
        <div className={styles.heroLeft}>
          <div className={styles.statusLine} role="status">
            <span
              className={`${styles.statusDot} ${isOpenNow ? styles.statusDotLive : styles.statusDotOff}`}
              aria-hidden="true"
            />
            <span className={styles.statusText}>
              {isOpenNow
                ? `${openLabel} · Hasta ${fmtHour(closeHour)}`
                : `Abrimos ${fmtHour(openHour)} · ${closedLabel}`}
            </span>
          </div>

          <h1 className={styles.heroTitle}>
            Alta coctelería y{" "}
            <span className={styles.heroTitleAccent}>cocina de autor</span>
          </h1>

          <p className={styles.heroSubtitle}>
            Mixología botánica, destilados seleccionados y cocina a la brasa en{" "}
            {venueName || "Nebula"}. Reserva tu mesa o pide directo desde tu celular.
          </p>

          <div className={styles.heroActions}>
            <Link href="/cliente/carta" className={styles.primaryButton}>
              <UtensilsCrossed size={16} aria-hidden="true" />
              <span>Ver la carta</span>
            </Link>

            <Link href="/cliente/reservas" className={styles.secondaryButton}>
              <Calendar size={16} aria-hidden="true" />
              <span>Reservar mesa</span>
            </Link>

            <Link href="/cliente/ruleta" className={styles.textAction}>
              Probar la ruleta
            </Link>
          </div>
        </div>

        {spotlight && (
          <aside className={styles.spotlightCard} aria-label="Sugerencia de esta noche">
            <div className={styles.spotlightHeader}>
              <span className={styles.spotlightKicker}>Sugerencia de la casa</span>
              <Link href="/cliente/carta" className={styles.spotlightMore}>
                Ver carta
              </Link>
            </div>

            {spotlightImage && (
              <div className={styles.spotlightImageWrap}>
                <img
                  src={spotlightImage}
                  alt={spotlight.name}
                  className={styles.spotlightImage}
                  fetchPriority="high"
                />
                <div className={styles.spotlightImageShade} aria-hidden="true" />
              </div>
            )}

            <div className={styles.spotlightBody}>
              <div className={styles.spotlightMetaRow}>
                {spotlightIsDrink ? (
                  <GlassWater size={14} className={styles.spotlightIcon} aria-hidden="true" />
                ) : (
                  <ChefHat size={14} className={styles.spotlightIcon} aria-hidden="true" />
                )}
                <span className={styles.spotlightCategory}>{spotlight.category}</span>
              </div>

              <h2 className={styles.spotlightName}>{spotlight.name}</h2>

              {spotlight.description && (
                <p className={styles.spotlightDesc}>{spotlight.description}</p>
              )}

              <div className={styles.spotlightFooter}>
                <span className={styles.spotlightPrice}>
                  {fmtPrice(spotlight.dynamicPrice ?? spotlight.price ?? 0)}
                </span>

                <button
                  type="button"
                  onClick={handleQuickAdd}
                  className={`${styles.spotlightAddBtn} ${added ? styles.spotlightAddBtnDone : ""}`}
                >
                  {added ? (
                    <>
                      <Check size={14} aria-hidden="true" />
                      <span>Agregado</span>
                    </>
                  ) : (
                    <>
                      <Plus size={14} aria-hidden="true" />
                      <span>Pedir ahora</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>
    </section>
  );
}
