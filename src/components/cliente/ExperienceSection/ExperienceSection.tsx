"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import styles from "./ExperienceSection.module.css";

const PILLARS = [
  {
    title: "Hielo tallado",
    desc: "Alta densidad para enfriar sin aguar el equilibrio del trago.",
  },
  {
    title: "Fuegos y brasa",
    desc: "Tapas de cocina viva y cortes pensados para maridar con barra.",
  },
  {
    title: "Atmósfera nocturna",
    desc: "Iluminación cálida, música curada y ritmo pausado.",
  },
  {
    title: "Club de fidelidad",
    desc: "Puntos por consumo, ruleta y premios desde la app móvil.",
  },
];

export function ExperienceSection() {
  return (
    <section className={styles.section}>
      <div className={styles.container}>
        <div className={styles.grid}>
          <div className={styles.imageWrap}>
            <img
              src="https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=1200&q=80"
              alt="Barra nocturna iluminada con coctelería de autor"
              loading="lazy"
              className={styles.image}
            />
            <div className={styles.imageOverlay} aria-hidden="true" />
          </div>

          <div className={styles.content}>
            <h2 className={styles.title}>
              La alquimia de la barra y el fuego de la cocina
            </h2>

            <p className={styles.description}>
              Cada cóctel nace de infusiones propias, clarificados precisos y
              destilados seleccionados. Cada plato sale de las brasas diseñado
              para acompañar las notas aromáticas de tu mesa.
            </p>

            <dl className={styles.attributes}>
              {PILLARS.map((item) => (
                <div key={item.title} className={styles.attributeItem}>
                  <dt>{item.title}</dt>
                  <dd>{item.desc}</dd>
                </div>
              ))}
            </dl>

            <div className={styles.ctaRow}>
              <Link href="/cliente/reservas" className={styles.cta}>
                <span>Reservar mesa o barra</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
