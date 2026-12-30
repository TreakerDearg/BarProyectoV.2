"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Tag } from "lucide-react";
import { getPublicPromotions } from "@/lib/api/bartender";
import { useClienteStore } from "@/stores/useClienteStore";
import type { PromotionPublicDTO } from "@/lib/types/api";
import socket from "@/lib/api/socket";
import styles from "./PromotionCard.module.css";

function fmtPrice(n: number) {
  return n.toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  });
}

function calcDiscountedPrice(basePrice: number, type: string, value: number): number | null {
  if (type === "PERCENT") return Math.max(0, basePrice * (1 - value / 100));
  if (type === "FLAT") return Math.max(0, basePrice - value);
  return null;
}

export function PromotionCard() {
  const [promotions, setPromotions] = useState<PromotionPublicDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const addToCart = useClienteStore((s) => s.addToCart);

  useEffect(() => {
    const load = () => {
      getPublicPromotions()
        .then((data) => setPromotions(data.filter((p) => p.active).slice(0, 3)))
        .catch(() => setPromotions([]))
        .finally(() => setLoading(false));
    };

    load();
    socket.on("promotion:update", load);
    socket.on("promotion:change", load);

    return () => {
      socket.off("promotion:update", load);
      socket.off("promotion:change", load);
    };
  }, []);

  if (!loading && promotions.length === 0) return null;

  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <div className={styles.header}>
          <div>
            <h2 className={styles.title}>Promociones de hoy</h2>
            <p className={styles.subtitle}>
              Beneficios activos en barra y salón por tiempo limitado.
            </p>
          </div>
          <Link href="/cliente/carta" className={styles.allLink}>
            <span>Aplicar en carta</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className={styles.grid}>
            {[0, 1].map((i) => (
              <div key={i} className={styles.skeleton} aria-hidden="true" />
            ))}
          </div>
        ) : (
          <div className={styles.grid}>
            {promotions.map((promo) => {
              const product = promo.applicableProducts?.[0]?.id
                ? promo.applicableProducts[0]
                : null;
              const basePrice = product?.price ?? 0;
              const discountedPrice = product
                ? calcDiscountedPrice(basePrice, promo.type, promo.value)
                : null;
              const promoImg =
                promo.image && (promo.image.startsWith("http") || promo.image.startsWith("/"))
                  ? promo.image
                  : product?.image &&
                      (product.image.startsWith("http") || product.image.startsWith("/"))
                    ? product.image
                    : "";
              const hasImage = Boolean(promoImg);

              const categoriesLabel =
                promo.applicableCategories && promo.applicableCategories.length > 0
                  ? promo.applicableCategories.join(" · ")
                  : "Barra y cocina";

              const discountLabel =
                promo.type === "PERCENT"
                  ? `-${promo.value}%`
                  : promo.type === "FLAT"
                    ? `-${fmtPrice(promo.value)}`
                    : promo.type === "2X1"
                      ? "2×1"
                      : "Promo";

              return (
                <article key={promo.id} className={styles.ticket}>
                  <div className={styles.ticketTop}>
                    <div className={styles.valueStamp}>
                      <span className={styles.valueText}>{discountLabel}</span>
                    </div>

                    {hasImage && promoImg && (
                      <img
                        src={promoImg}
                        alt={promo.name || product?.name || "Promoción"}
                        className={styles.thumb}
                        loading="lazy"
                      />
                    )}
                  </div>

                  <div className={styles.ticketBody}>
                    <span className={styles.meta}>
                      <Tag size={11} aria-hidden="true" />
                      {product ? promo.name : categoriesLabel}
                    </span>

                    <h3 className={styles.name}>{product?.name ?? promo.name}</h3>

                    {promo.description && (
                      <p className={styles.desc}>{promo.description}</p>
                    )}

                    {product && basePrice > 0 && (
                      <div className={styles.priceRow}>
                        <span className={styles.currentPrice}>
                          {fmtPrice(discountedPrice ?? basePrice)}
                        </span>
                        {discountedPrice !== null && (
                          <span className={styles.originalPrice}>{fmtPrice(basePrice)}</span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className={styles.ticketFooter}>
                    {product ? (
                      <button
                        type="button"
                        className={styles.ctaBtn}
                        onClick={() =>
                          addToCart({
                            productId: product.id,
                            name: product.name ?? promo.name,
                            quantity: 1,
                            notes: "",
                            price: discountedPrice ?? basePrice,
                          })
                        }
                        disabled={!product.available}
                      >
                        Agregar al pedido
                      </button>
                    ) : (
                      <Link href="/cliente/carta" className={styles.ctaBtn}>
                        Ver en carta
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
