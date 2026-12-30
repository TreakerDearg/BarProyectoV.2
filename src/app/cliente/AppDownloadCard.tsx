"use client";

import Link from "next/link";
import { ArrowRight, Smartphone } from "lucide-react";
import styles from "./AppDownloadCard.module.css";

export function AppDownloadCard() {
  return (
    <section className={styles.wrapper} aria-labelledby="download-app-title">
      <div className={styles.container}>
        <div className={styles.card}>
          <div className={styles.icon} aria-hidden="true">
            <Smartphone size={20} />
          </div>
          <div className={styles.content}>
            <h2 id="download-app-title" className={styles.title}>
              Lleva Nebula en tu teléfono
            </h2>
            <p className={styles.desc}>
              Suma puntos en cada visita, revisa tus cupones activos y pide más rápido desde la app.
            </p>
          </div>
          <Link href="/cliente/descargar" className={styles.link}>
            <span>Descargar app</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
