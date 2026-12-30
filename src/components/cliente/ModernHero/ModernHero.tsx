"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  UtensilsCrossed,
  Sparkles,
  GlassWater,
  ChefHat,
  Calendar,
  Wine,
  Plus,
  Check,
  ArrowRight,
} from "lucide-react";
import { getPublicProducts, getWebShowcase } from "@/lib/api/bartender";
import { useClienteStore } from "@/stores/useClienteStore";
import type { ProductPublicDTO, WebScheduleDTO } from "@/lib/types/api";
import styles from "./ModernHero.module.css";

function fmtPrice(n: number) {
  return n.toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  });
}

function isOpenAtHour(hour: number, openHour: number, closeHour: number): boolean {
  if (openHour === closeHour) return true;
  if (openHour < closeHour) return hour >= openHour && hour < closeHour;
  return hour >= openHour || hour < closeHour;
}

const fmtHour = (h: number) => `${String(h).padStart(2, "0")}:00`;

export function ModernHero() {
  const [spotlight, setSpotlight] = useState<ProductPublicDTO | null>(null);
  const [schedule, setSchedule] = useState<Pick<WebScheduleDTO, "openHour" | "closeHour" | "openLabel" | "closedLabel">>({
    openHour: 18,
    closeHour: 4,
    openLabel: "Barra y Fuegos en Servicio",
    closedLabel: "Reservas Online",
  });
  const [isOpenNow, setIsOpenNow] = useState(true);
  const [added, setAdded] = useState(false);

  const addToCart = useClienteStore((s) => s.addToCart);

  useEffect(() => {
    const hour = new Date().getHours();
    setIsOpenNow(isOpenAtHour(hour, 18, 4));

    getWebShowcase()
      .then((showcase) => {
        if (showcase?.webSchedule) {
          const ws = showcase.webSchedule;
          setSchedule({
            openHour: ws.openHour ?? 18,
            closeHour: ws.closeHour ?? 4,
            openLabel: ws.openLabel || "Barra y Fuegos en Servicio",
            closedLabel: ws.closedLabel || "Reservas Online",
          });
          setIsOpenNow(isOpenAtHour(hour, ws.openHour ?? 18, ws.closeHour ?? 4));
        }
        const featList = showcase?.homeFeatured?.products?.filter((p) => p.available) ?? [];
        if (featList.length > 0) {
          setSpotlight(featList[0]);
          return;
        }
        return getPublicProducts().then((products) => {
          const list = Array.isArray(products) ? products.filter((p) => p.available) : [];
          setSpotlight(list.find((p) => p.featured) ?? list[0] ?? null);
        });
      })
      .catch(() => {
        getPublicProducts()
          .then((products) => {
            const list = Array.isArray(products) ? products.filter((p) => p.available) : [];
            setSpotlight(list.find((p) => p.featured) ?? list[0] ?? null);
          })
          .catch(() => {});
      });
  }, []);

  const handleQuickAdd = () => {
    if (!spotlight) return;
    addToCart({
      productId: spotlight.id,
      name:      spotlight.name,
      price:     spotlight.dynamicPrice ?? spotlight.price,
      notes:     "",
      quantity:  1,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };

  return (
    <section className={styles.hero}>
      <div className={styles.heroBackground} />
      <div className={styles.heroImage} />
      <div className={styles.heroSpotlight} />
      <div className={styles.heroOverlay} />

      <div className={styles.heroGrid}>
        {/* Columna Izquierda: Identidad Restobar & CTAs */}
        <div className={styles.heroLeft}>
          <div className={styles.statusPill}>
            <span className={`${styles.statusDot} ${isOpenNow ? styles.statusDotLive : styles.statusDotOff}`} />
            <span className={styles.statusText}>
              {isOpenNow
                ? `${schedule.openLabel} · Hasta ${fmtHour(schedule.closeHour)}`
                : `Abrimos ${fmtHour(schedule.openHour)} · ${schedule.closedLabel}`}
            </span>
          </div>

          <h1 className={styles.heroTitle}>
            Alta Coctelería &amp;
            <span className={styles.heroTitleGold}> Cocina de Autor</span>
          </h1>

          <p className={styles.heroSubtitle}>
            Mixología botánica, destilados añejos y fuegos a la brasa en una
            atmósfera íntima diseñada para disfrutar sin prisa.
          </p>

          <div className={styles.heroActions}>
            <Link href="/cliente/carta" className={styles.primaryButton}>
              <UtensilsCrossed className="h-4 w-4 shrink-0" />
              <span>Ver la Carta</span>
            </Link>

            <Link href="/cliente/reservas" className={styles.secondaryButton}>
              <Calendar className="h-4 w-4 shrink-0 text-[#F0B429]" />
              <span>Reservar Mesa</span>
            </Link>

            <Link href="/cliente/ruleta" className={styles.roulettePill}>
              <Sparkles className="h-4 w-4 shrink-0 text-[#F0B429]" />
              <span>Ruleta</span>
            </Link>
          </div>

          <div className={styles.featureChips}>
            <span className={styles.featureChip}>
              <GlassWater size={13} className="text-[#F0B429]" /> Hielo Tallado
            </span>
            <span className={styles.featureChip}>
              <ChefHat size={13} className="text-[#F0B429]" /> Fuegos &amp; Tapas
            </span>
            <span className={styles.featureChip}>
              <Wine size={13} className="text-[#F0B429]" /> Cava Privada
            </span>
          </div>
        </div>

        {/* Columna Derecha: Sugerencia de Esta Noche */}
        <div className={styles.heroRight}>
          <div className={styles.spotlightCard}>
            <div className={styles.spotlightHeader}>
              <span className={styles.spotlightTag}>
                <Sparkles size={12} /> Sugerencia de Esta Noche
              </span>
              <Link href="/cliente/carta" className={styles.spotlightLink}>
                Carta completa <ArrowRight size={13} />
              </Link>
            </div>

            <div className={styles.spotlightMedia}>
              {spotlight?.image ? (
                <img
                  src={spotlight.image}
                  alt={spotlight.name}
                  className={styles.spotlightImg}
                />
              ) : (
                <div className={styles.spotlightImgFallback}>
                  <GlassWater size={36} className="text-[#F0B429]/60" />
                </div>
              )}
              <div className={styles.spotlightMediaOverlay} />
              {spotlight?.category && (
                <span className={styles.spotlightCat}>{spotlight.category}</span>
              )}
            </div>

            <div className={styles.spotlightBody}>
              <h2 className={styles.spotlightName}>
                {spotlight?.name ?? "Nebula Signature Experience"}
              </h2>
              <p className={styles.spotlightDesc}>
                {spotlight?.description ||
                  "Selección especial de nuestro equipo de barra y cocina para comenzar la noche."}
              </p>

              <div className={styles.spotlightFooter}>
                <span className={styles.spotlightPrice}>
                  {spotlight
                    ? fmtPrice(spotlight.dynamicPrice ?? spotlight.price)
                    : "Disponible en barra"}
                </span>

                {spotlight ? (
                  <button
                    type="button"
                    onClick={handleQuickAdd}
                    className={`${styles.spotlightAddBtn} ${added ? styles.spotlightAddBtnDone : ""}`}
                  >
                    {added ? <Check size={15} /> : <Plus size={15} />}
                    <span>{added ? "Agregado" : "Pedir ahora"}</span>
                  </button>
                ) : (
                  <Link href="/cliente/carta" className={styles.spotlightAddBtn}>
                    <span>Explorar</span>
                    <ArrowRight size={14} />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
