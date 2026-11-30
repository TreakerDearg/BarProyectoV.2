"use client";

import { ModernHero } from "@/components/cliente/ModernHero/ModernHero";
import { PromotionCard } from "@/components/cliente/PromotionCard/PromotionCard";
import { ModernProductCard } from "@/components/cliente/ModernProductCard/ModernProductCard";
import { ExperienceSection } from "@/components/cliente/ExperienceSection/ExperienceSection";
import { CTAFinal } from "@/components/cliente/CTAFinal/CTAFinal";
import { AppDownloadCard } from "./AppDownloadCard";

export default function ClienteHomePage() {
  return (
    <div className="flex flex-col gap-0 min-h-screen bg-[#090C10]">
      {/* 1. Hero Editorial Split con Sugerencia de la Noche */}
      <ModernHero />

      {/* 2. Selección de Autor / Carta Interactiva en Vivo */}
      <ModernProductCard />

      {/* 3. Promociones Especiales y Happy Hour */}
      <PromotionCard />

      {/* 4. Experiencia & Filosofía de Barra y Fuegos */}
      <ExperienceSection />

      {/* 5. Club Nebula & App Móvil (alineado al contenedor principal) */}
      <section className="w-full py-6">
        <div className="max-w-[1200px] w-full mx-auto px-4 sm:px-6 lg:px-8">
          <AppDownloadCard />
        </div>
      </section>

      {/* 6. Cierre Editorial: Horarios, Ubicación & Reservas */}
      <CTAFinal />
    </div>
  );
}
