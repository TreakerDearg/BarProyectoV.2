"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChefHat, GlassWater, Sparkles, Wine } from "lucide-react";
import { getProductCategories, type ProductCategoryPublic } from "@/lib/api/bartender";
import type { WebPillarDTO, WebPillarIconKey } from "@/lib/types/api";
import styles from "./CategoryCards.module.css";

interface PillarItem {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  image: string;
  href: string;
  iconKey: WebPillarIconKey;
}

const ICON_BY_KEY: Record<WebPillarIconKey, typeof GlassWater> = {
  bar: GlassWater,
  kitchen: ChefHat,
  cava: Wine,
  sweets: Sparkles,
};

const FALLBACK_PILLARS: PillarItem[] = [
  {
    id: "bar",
    title: "Cócteles de Autor",
    subtitle: "Clarificados botánicos, ahumados y hielo tallado a mano",
    tag: "Barra",
    image: "https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=800&q=80",
    href: "/cliente/carta?type=drink",
    iconKey: "bar",
  },
  {
    id: "kitchen",
    title: "Cocina de Fuegos",
    subtitle: "Cortes madurados, tapas ahumadas y bocados para compartir",
    tag: "Cocina",
    image: "https://images.unsplash.com/photo-1544025162-d76694265947?w=800&q=80",
    href: "/cliente/carta?type=food",
    iconKey: "kitchen",
  },
  {
    id: "cava",
    title: "Cava & Destilados",
    subtitle: "Etiquetas seleccionadas, whiskies de autor y aperitivos",
    tag: "Cava",
    image: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=800&q=80",
    href: "/cliente/carta?category=Vinos",
    iconKey: "cava",
  },
  {
    id: "sweets",
    title: "Postres & Sobremesa",
    subtitle: "Chocolates amargos, pastelería fina y digestivos nocturnos",
    tag: "Cierre dulce",
    image: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=800&q=80",
    href: "/cliente/carta?category=Postres",
    iconKey: "sweets",
  },
];

interface CategoryCardsProps {
  initialPillars?: WebPillarDTO[];
}

export function CategoryCards({ initialPillars }: CategoryCardsProps) {
  const [categories, setCategories] = useState<ProductCategoryPublic[]>([]);

  useEffect(() => {
    getProductCategories()
      .then((data) => {
        if (data.length > 0) setCategories(data.slice(0, 8));
      })
      .catch(() => {});
  }, []);

  const pillars: PillarItem[] =
    Array.isArray(initialPillars) && initialPillars.length > 0
      ? initialPillars
          .filter((p) => p.enabled !== false)
          .map((p) => ({
            id: p.id,
            title: p.title,
            subtitle: p.subtitle,
            tag: p.tag,
            image: p.image,
            href: p.href || "/cliente/carta",
            iconKey: p.iconKey || "bar",
          }))
      : FALLBACK_PILLARS;

  if (pillars.length === 0) return null;

  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <div className={styles.header}>
          <div>
            <h2 className={styles.title}>Cuatro sectores, una noche</h2>
            <p className={styles.subtitle}>
              Explora cada mundo del resto-bar y ve directo a su carta.
            </p>
          </div>
          <Link href="/cliente/carta" className={styles.allLink}>
            <span>Ver carta completa</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>

        <div className={styles.grid}>
          {pillars.map((pillar) => {
            const Icon = ICON_BY_KEY[pillar.iconKey] || GlassWater;
            return (
              <Link key={pillar.id} href={pillar.href} className={styles.card}>
                <div className={styles.imageWrap}>
                  {pillar.image && (
                    <img
                      src={pillar.image}
                      alt={pillar.title}
                      loading="lazy"
                      className={styles.image}
                    />
                  )}
                  <div className={styles.shade} aria-hidden="true" />
                  <span className={styles.tag}>
                    <Icon size={12} aria-hidden="true" />
                    {pillar.tag}
                  </span>
                </div>
                <div className={styles.body}>
                  <h3 className={styles.cardTitle}>{pillar.title}</h3>
                  <p className={styles.cardDesc}>{pillar.subtitle}</p>
                </div>
              </Link>
            );
          })}
        </div>

        {categories.length > 0 && (
          <div className={styles.tagsBar}>
            <span className={styles.tagsLabel}>Categorías en carta:</span>
            <div className={styles.tagsList}>
              {categories.map((c) => (
                <Link
                  key={c.id}
                  href={`/cliente/carta?category=${encodeURIComponent(c.name)}`}
                  className={styles.quickTag}
                >
                  {c.name}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
