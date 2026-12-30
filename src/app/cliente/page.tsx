"use client";

import { useEffect, useState } from "react";
import { getPublicProducts, getWebShowcase } from "@/lib/api/bartender";
import type { ProductPublicDTO, WebShowcaseDTO } from "@/lib/types/api";
import { ModernHero } from "@/components/cliente/ModernHero/ModernHero";
import { CategoryCards } from "@/components/cliente/CategoryCards/CategoryCards";
import { ModernProductCard } from "@/components/cliente/ModernProductCard/ModernProductCard";
import { PromotionCard } from "@/components/cliente/PromotionCard/PromotionCard";
import { ExperienceSection } from "@/components/cliente/ExperienceSection/ExperienceSection";
import { CTAFinal } from "@/components/cliente/CTAFinal/CTAFinal";
import { AppDownloadCard } from "./AppDownloadCard";

export default function ClienteHomePage() {
  const [showcase, setShowcase] = useState<WebShowcaseDTO | null>(null);
  const [fallbackProducts, setFallbackProducts] = useState<ProductPublicDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    Promise.allSettled([getWebShowcase(), getPublicProducts({ available: true })])
      .then(([showRes, prodRes]) => {
        if (!active) return;
        if (showRes.status === "fulfilled" && showRes.value) {
          setShowcase(showRes.value);
        }
        if (prodRes.status === "fulfilled" && Array.isArray(prodRes.value)) {
          setFallbackProducts(prodRes.value.filter((p) => p.available));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const featuredProducts =
    showcase?.homeFeatured?.products && showcase.homeFeatured.products.length > 0
      ? showcase.homeFeatured.products
      : fallbackProducts.slice(0, showcase?.homeFeatured?.maxItems || 6);

  const spotlight =
    featuredProducts.find((p) => p.available !== false) ??
    fallbackProducts[0] ??
    null;

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh", background: "var(--bg)" }}>
      {/* 1. Hero editorial split */}
      <ModernHero
        spotlight={spotlight}
        webSchedule={showcase?.webSchedule}
        venueName={showcase?.business?.name}
      />

      {/* 2. Los 4 pilares resto-bar (editables desde /web) */}
      <CategoryCards initialPillars={showcase?.webPillars} />

      {/* 3. Selección de la casa */}
      <ModernProductCard
        initialFeatured={showcase?.homeFeatured}
        fallbackProducts={fallbackProducts}
        initialLoading={loading}
      />

      {/* 4. Promociones activas (tickets compactos sin cajas vacías) */}
      <PromotionCard />

      {/* 5. Filosofía resto-bar */}
      <ExperienceSection />

      {/* 6. App móvil alineada */}
      <AppDownloadCard />

      {/* 7. Cierre editorial con horarios, dirección y WhatsApp reales */}
      <CTAFinal
        business={showcase?.business}
        webSchedule={showcase?.webSchedule}
      />
    </div>
  );
}
