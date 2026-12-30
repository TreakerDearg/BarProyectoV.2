"use client";

import { memo, useState } from "react";
import { GlassWater, UtensilsCrossed, Plus, Check, Heart } from "lucide-react";
import type { ProductPublicDTO } from "@/lib/types/api";
import type { ProductPromotion } from "@/hooks/usePromotions";
import { useFavorites } from "@/hooks/useFavorites";
import { useClienteStore } from "@/stores/useClienteStore";
import styles from "./ProductCard.module.css";

interface ProductCardProps {
  product: ProductPublicDTO;
  promotion: ProductPromotion | null;
  cartQty: number;
  onAdd: (product: ProductPublicDTO) => void;
  onOpenDetail: (product: ProductPublicDTO) => void;
}

function formatPrice(n: number): string {
  return n.toLocaleString("es-AR", { maximumFractionDigits: 0 });
}

export const ProductCard = memo(function ProductCard({
  product,
  promotion,
  cartQty,
  onAdd,
  onOpenDetail,
}: ProductCardProps) {
  const [imgError, setImgError] = useState(false);

  const user = useClienteStore((s) => s.user);
  const { isFavorite, toggleFavorite } = useFavorites();
  const favActive = user ? isFavorite(product.id) : false;

  const isAvailable = product.available !== false;
  const listPrice = product.multiplierPrice ?? product.price;
  const displayPrice = promotion?.promoPrice ?? product.dynamicPrice ?? product.price;
  const strikePrice =
    displayPrice < listPrice
      ? listPrice
      : !promotion && displayPrice < product.price
        ? product.price
        : null;
  const dynamicDiscountPct =
    !promotion && strikePrice != null && strikePrice > 0
      ? Math.round((1 - displayPrice / strikePrice) * 100)
      : 0;
  const badgeLabel = promotion?.label ?? (dynamicDiscountPct > 0 ? `-${dynamicDiscountPct}%` : null);

  const isDrink = product.type === "drink";
  const hasImage = Boolean(product.image && !imgError);

  return (
    <article
      className={`${styles.card} ${hasImage ? styles.cardWithImage : styles.cardCompact} ${!isAvailable ? styles.cardUnavailable : ""
        }`}
      aria-label={`${product.name}${!isAvailable ? " (Agotado)" : ""}`}
    >
      {/* Imagen real 4:3 solo si existe */}
      {hasImage && (
        <button
          type="button"
          className={styles.imageBtn}
          onClick={() => isAvailable && onOpenDetail(product)}
          aria-label={`Ver detalle de ${product.name}`}
          tabIndex={isAvailable ? 0 : -1}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.image}
            alt={product.name}
            className={styles.image}
            onError={() => setImgError(true)}
            loading="lazy"
          />

          {!isAvailable && (
            <div className={styles.unavailableBadge} aria-hidden="true">
              Agotado
            </div>
          )}

          {badgeLabel && isAvailable && (
            <div className={styles.promoBadge} aria-label={`Promoción: ${badgeLabel}`}>
              {badgeLabel}
            </div>
          )}

          {product.featured && isAvailable && !badgeLabel && (
            <div className={styles.featuredBadge} aria-hidden="true">
              Destacado
            </div>
          )}
        </button>
      )}

      {/* Contenido */}
      <div
        className={styles.content}
        onClick={() => isAvailable && onOpenDetail(product)}
        role="button"
        tabIndex={isAvailable ? 0 : -1}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && isAvailable) {
            e.preventDefault();
            onOpenDetail(product);
          }
        }}
      >
        {hasImage ? (
          <>
            <div className={styles.topRow}>
              <span className={styles.typeLabel} aria-hidden="true">
                {isDrink ? "Bebida" : "Cocina"}
                {product.category ? ` · ${product.category}` : ""}
              </span>
              {user && (
                <button
                  type="button"
                  className={`${styles.favBtn} ${favActive ? styles.favBtnActive : ""}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(product.id);
                  }}
                  aria-label={
                    favActive
                      ? `Quitar ${product.name} de favoritos`
                      : `Guardar ${product.name} en favoritos`
                  }
                  aria-pressed={favActive}
                >
                  <Heart size={15} fill={favActive ? "currentColor" : "none"} />
                </button>
              )}
            </div>

            <div className={styles.textBlock}>
              <h3 className={styles.name}>{product.name}</h3>
              {product.description && (
                <p className={styles.description}>{product.description}</p>
              )}
            </div>

            <div className={styles.footer}>
              <div className={styles.priceBlock}>
                {strikePrice != null && (
                  <span
                    className={styles.strikePrice}
                    aria-label={`Precio original: $${formatPrice(strikePrice)}`}
                  >
                    ${formatPrice(strikePrice)}
                  </span>
                )}
                <span
                  className={`${styles.price} ${promotion?.promoPrice != null ? styles.promoPrice : ""
                    }`}
                  aria-label={`Precio: $${formatPrice(displayPrice)}`}
                >
                  ${formatPrice(displayPrice)}
                </span>
              </div>

              <button
                type="button"
                className={`${styles.addPill} ${cartQty > 0 ? styles.addPillActive : ""}`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (isAvailable) onAdd(product);
                }}
                disabled={!isAvailable}
                aria-label={
                  cartQty > 0
                    ? `${cartQty} en el pedido, agregar otro`
                    : `Agregar ${product.name} al pedido`
                }
              >
                {cartQty > 0 ? (
                  <>
                    <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                    <span>{cartQty}</span>
                  </>
                ) : (
                  <>
                    <Plus size={14} strokeWidth={2.5} aria-hidden="true" />
                    <span>Agregar</span>
                  </>
                )}
              </button>
            </div>
          </>
        ) : (
          /* Layout horizontal compacto para productos sin foto */
          <div className={styles.compactRow}>
            <div className={styles.emblemBox} aria-hidden="true">
              {isDrink ? <GlassWater size={20} /> : <UtensilsCrossed size={20} />}
            </div>

            <div className={styles.compactBody}>
              <div className={styles.compactMetaLine}>
                <span className={styles.typeLabel} aria-hidden="true">
                  {isDrink ? "Bebida" : "Cocina"}
                  {product.category ? ` · ${product.category}` : ""}
                </span>
                {!isAvailable && <span className={styles.inlineSoldOut}>Agotado</span>}
                {badgeLabel && isAvailable && (
                  <span className={styles.inlinePromo}>{badgeLabel}</span>
                )}
                {product.featured && isAvailable && !badgeLabel && (
                  <span className={styles.inlineFeatured}>Destacado</span>
                )}
              </div>

              <h3 className={styles.name}>{product.name}</h3>
              {product.description && (
                <p className={styles.description}>{product.description}</p>
              )}

              <div className={styles.compactFooter}>
                <div className={styles.priceBlock}>
                  {strikePrice != null && (
                    <span
                      className={styles.strikePrice}
                      aria-label={`Precio original: $${formatPrice(strikePrice)}`}
                    >
                      ${formatPrice(strikePrice)}
                    </span>
                  )}
                  <span
                    className={`${styles.price} ${promotion?.promoPrice != null ? styles.promoPrice : ""
                      }`}
                    aria-label={`Precio: $${formatPrice(displayPrice)}`}
                  >
                    ${formatPrice(displayPrice)}
                  </span>
                </div>

                <div className={styles.compactActions}>
                  {user && (
                    <button
                      type="button"
                      className={`${styles.favBtn} ${favActive ? styles.favBtnActive : ""}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(product.id);
                      }}
                      aria-label={
                        favActive
                          ? `Quitar ${product.name} de favoritos`
                          : `Guardar ${product.name} en favoritos`
                      }
                      aria-pressed={favActive}
                    >
                      <Heart size={14} fill={favActive ? "currentColor" : "none"} />
                    </button>
                  )}

                  <button
                    type="button"
                    className={`${styles.addPill} ${cartQty > 0 ? styles.addPillActive : ""}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isAvailable) onAdd(product);
                    }}
                    disabled={!isAvailable}
                    aria-label={
                      cartQty > 0
                        ? `${cartQty} en el pedido, agregar otro`
                        : `Agregar ${product.name} al pedido`
                    }
                  >
                    {cartQty > 0 ? (
                      <>
                        <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                        <span>{cartQty}</span>
                      </>
                    ) : (
                      <>
                        <Plus size={14} strokeWidth={2.5} aria-hidden="true" />
                        <span>Agregar</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </article>
  );
});
