"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { GlassWater, ChefHat, Wine, Sparkles, ArrowRight, Layers } from "lucide-react";
import { getProductCategories, getWebShowcase, type ProductCategoryPublic } from "@/lib/api/bartender";
import type { WebPillarIconKey } from "@/lib/types/api";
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
    tag: "Barra & Spirits",
    image: "https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=800&q=80",
    href: "/cliente/carta?type=drink",
    iconKey: "bar",
  },
  {
    id: "kitchen",
    title: "Cocina de Fuegos & Tapas",
    subtitle: "Cortes madurados, tapas ahumadas y bocados para compartir",
    tag: "Cocina Viva",
    image: "https://images.unsplash.com/photo-1544025162-d76694265947?w=800&q=80",
    href: "/cliente/carta?type=food",
    iconKey: "kitchen",
  },
  {
    id: "cava",
    title: "Cava & Destilados Puros",
    subtitle: "Etiquetas seleccionadas, whiskies de autor y aperitivos",
    tag: "Cava Nebula",
    image: "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=800&q=80",
    href: "/cliente/carta?category=Vinos",
    iconKey: "cava",
  },
  {
    id: "sweets",
    title: "Postres & Sobremesa",
    subtitle: "Chocolates amargos, pastelería fina y digestivos nocturnos",
    tag: "Cierre Dulce",
    image: "https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=800&q=80",
    href: "/cliente/carta?category=Postres",
    iconKey: "sweets",
  },
];

export function CategoryCards() {
  const [categories, setCategories] = useState<ProductCategoryPublic[]>([]);
  const [pillars, setPillars] = useState<PillarItem[]>(FALLBACK_PILLARS);

  useEffect(() => {
    getProductCategories()
      .then((data) => {
        if (data.length > 0) {
          setCategories(data.slice(0, 8));
        }
      })
      .catch(() => { /* silencioso */ });

    getWebShowcase()
      .then((showcase) => {
        if (Array.isArray(showcase?.webPillars) && showcase.webPillars.length > 0) {
          const active = showcase.webPillars
            .filter((p) => p.enabled !== false)
            .map((p) => ({
              id: p.id,
              title: p.title,
              subtitle: p.subtitle,
              tag: p.tag,
              image: p.image,
              href: p.href || "/cliente/carta",
              iconKey: p.iconKey || "bar",
            }));
          if (active.length > 0) setPillars(active);
        }
      })
      .catch(() => { /* conserva fallback */ });
  }, []);

  return (
    <section className={styles.categoriesSection}>
      <div className={styles.container}>
        {/* Encabezado editorial */}
        <div className={styles.sectionHeader}>
          <div className={styles.sectionKicker}>
            <Layers size={13} className="text-[#F0B429]" />
            <span>Nuestros Cuatro Mundos</span>
          </div>
          <div className={styles.titleRow}>
            <h2 className={styles.sectionTitle}>
              Experiencias de Barra & Cocina
            </h2>
            <Link href="/cliente/carta" className={styles.exploreAllLink}>
              <span>Ver carta completa</span>
              <ArrowRight size={14} />
            </Link>
          </div>
          <p className={styles.sectionSubtitle}>
            Diseñamos cada sector con identidad propia para que cada visita tenga su propio ritmo.
          </p>
        </div>

        {/* Grilla 4 Pilares Resto-Bar */}
        <div className={styles.pillarsGrid}>
          {pillars.map((pillar) => {
            const Icon = ICON_BY_KEY[pillar.iconKey] || GlassWater;
            return (
              <Link
                key={pillar.id}
                href={pillar.href}
                className={styles.pillarCard}
              >
                <div className={styles.pillarImageWrap}>
                  <img
                    src={pillar.image}
                    alt={pillar.title}
                    loading="lazy"
                    className={styles.pillarImage}
                  />
                  <div className={styles.pillarOverlay} />
                  <span className={styles.pillarBadge}>
                    <Icon size={12} />
                    {pillar.tag}
                  </span>
                </div>

                <div className={styles.pillarContent}>
                  <h3 className={styles.pillarTitle}>{pillar.title}</h3>
                  <p className={styles.pillarSubtitle}>{pillar.subtitle}</p>
                  <span className={styles.pillarAction}>
                    Explorar sector <ArrowRight size={13} />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Píldoras de Categorías Específicas Dinámicas */}
        {categories.length > 0 && (
          <div className={styles.quickTagsContainer}>
            <span className={styles.quickTagsLabel}>Categorías activas hoy:</span>
            <div className={styles.quickTagsList}>
              {categories.map((c) => (
                <Link
                  key={c.id}
                  href={`/cliente/carta?category=${encodeURIComponent(c.name)}`}
                  className={styles.quickTag}
                >
                  <span>{c.name}</span>
                  {c.count > 0 && <span className={styles.tagCount}>{c.count}</span>}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
