"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChefHat, GlassWater, Plus } from "lucide-react";
import { useClienteStore } from "@/stores/useClienteStore";
import type { HomeFeaturedDTO, ProductPublicDTO } from "@/lib/types/api";
import styles from "./ModernProductCard.module.css";

interface ModernProductCardProps {
  initialFeatured?: HomeFeaturedDTO | null;
  fallbackProducts?: ProductPublicDTO[];
  initialLoading?: boolean;
}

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

function ProductCardItem({
  product,
  featuredLead,
}: {
  product: ProductPublicDTO;
  featuredLead?: boolean;
}) {
  const addToCart = useClienteStore((s) => s.addToCart);
  const cart = useClienteStore((s) => s.cart);
  const [added, setAdded] = useState(false);

  const inCartQty = cart.find((c) => c.productId === product.id)?.quantity ?? 0;
  const price = product.dynamicPrice ?? product.price ?? 0;
  const img = hasValidImage(product.image) ? product.image : null;
  const isDrink = product.type === "drink";

  const handleAdd = useCallback(() => {
    addToCart({
      productId: product.id,
      name: product.name,
      quantity: 1,
      notes: "",
      price,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  }, [addToCart, product, price]);

  return (
    <article
      className={`${styles.card} ${featuredLead ? styles.cardLead : ""} ${
        !product.available ? styles.cardUnavailable : ""
      }`}
    >
      {img ? (
        <div className={styles.imageWrap}>
          <img
            src={img}
            alt={product.name}
            loading="lazy"
            className={styles.image}
          />
          <div className={styles.imageShade} aria-hidden="true" />
          <span className={styles.typeTag}>
            {isDrink ? (
              <>
                <GlassWater size={11} aria-hidden="true" /> Barra
              </>
            ) : (
              <>
                <ChefHat size={11} aria-hidden="true" /> Cocina
              </>
            )}
          </span>
          {!product.available && (
            <span className={styles.soldOutTag}>Agotado</span>
          )}
        </div>
      ) : (
        <div className={styles.noImageHeader}>
          <span className={styles.typeTagStatic}>
            {isDrink ? (
              <>
                <GlassWater size={12} aria-hidden="true" /> Barra
              </>
            ) : (
              <>
                <ChefHat size={12} aria-hidden="true" /> Cocina
              </>
            )}
          </span>
          {!product.available && (
            <span className={styles.soldOutInline}>Agotado</span>
          )}
        </div>
      )}

      <div className={styles.content}>
        <span className={styles.category}>{product.category}</span>
        <h3 className={styles.name}>{product.name}</h3>
        {product.description && (
          <p className={styles.description}>{product.description}</p>
        )}

        <div className={styles.footer}>
          <span className={styles.price}>{fmtPrice(price)}</span>
          <button
            type="button"
            className={`${styles.addBtn} ${added ? styles.addBtnAdded : ""}`}
            onClick={handleAdd}
            disabled={!product.available}
            aria-label={`Agregar ${product.name} al pedido`}
          >
            {added ? (
              <>
                <Check size={14} aria-hidden="true" />
                <span>Agregado</span>
              </>
            ) : inCartQty > 0 ? (
              <>
                <Plus size={14} aria-hidden="true" />
                <span>Sumar ({inCartQty})</span>
              </>
            ) : (
              <>
                <Plus size={14} aria-hidden="true" />
                <span>Pedir</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}

export function ModernProductCard({
  initialFeatured,
  fallbackProducts = [],
  initialLoading = false,
}: ModernProductCardProps) {
  const [filterType, setFilterType] = useState<"all" | "drink" | "food">("all");

  const products = useMemo(() => {
    const feat = initialFeatured?.products;
    if (Array.isArray(feat) && feat.length > 0) return feat;
    return fallbackProducts.slice(0, initialFeatured?.maxItems || 6);
  }, [initialFeatured, fallbackProducts]);

  const filteredProducts = useMemo(() => {
    if (filterType === "all") return products;
    return products.filter((p) => p.type === filterType);
  }, [products, filterType]);

  const drinkCount = products.filter((p) => p.type === "drink").length;
  const foodCount = products.filter((p) => p.type === "food").length;

  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <div className={styles.header}>
          <div className={styles.headerText}>
            <h2 className={styles.title}>
              {initialFeatured?.headline || "Selección de la Casa"}
            </h2>
            <p className={styles.subtitle}>
              {initialFeatured?.subtitle ||
                "Cócteles insignia y creaciones culinarias curadas por nuestro equipo."}
            </p>
          </div>

          <Link href="/cliente/carta" className={styles.seeAll}>
            <span>Explorar carta</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>

        <div className={styles.filters} role="tablist" aria-label="Filtrar destacados">
          {(
            [
              { id: "all", label: `Todos (${products.length})` },
              { id: "drink", label: `Barra (${drinkCount})` },
              { id: "food", label: `Cocina (${foodCount})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={filterType === f.id}
              onClick={() => setFilterType(f.id)}
              className={`${styles.filterBtn} ${filterType === f.id ? styles.filterBtnActive : ""}`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {initialLoading ? (
          <div className={styles.grid}>
            {[0, 1, 2].map((i) => (
              <div key={i} className={styles.skeleton} aria-hidden="true" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className={styles.empty}>
            <p>No hay productos destacados en este sector por ahora.</p>
            <Link href="/cliente/carta" className={styles.emptyLink}>
              Ver toda la carta
            </Link>
          </div>
        ) : (
          <div className={styles.grid}>
            {filteredProducts.map((p, idx) => (
              <ProductCardItem
                key={p.id}
                product={p}
                featuredLead={filterType === "all" && filteredProducts.length === 3 && idx === 0}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
