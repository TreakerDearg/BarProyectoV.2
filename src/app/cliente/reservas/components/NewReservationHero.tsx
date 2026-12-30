"use client";

import { CalendarCheck, Check } from "lucide-react";
import styles from "../Reservas.module.css";

interface NewReservationHeroProps {
  currentStep: number;
  hasSlot: boolean;
  hasCustomerInfo: boolean;
  onStepClick?: (step: number) => void;
}

const STEPS = [
  { id: 0, label: "Fecha y Zona" },
  { id: 1, label: "Horario" },
  { id: 2, label: "Tus Datos" },
];

export function NewReservationHero({
  currentStep,
  hasSlot,
  hasCustomerInfo,
  onStepClick,
}: NewReservationHeroProps) {
  const isStepDone = (id: number) => {
    if (id === 0) return hasSlot || currentStep > 0;
    if (id === 1) return hasSlot;
    if (id === 2) return hasSlot && hasCustomerInfo;
    return false;
  };

  return (
    <header className={styles.heroBanner}>
      <div className={styles.heroInner}>
        <div className={styles.heroLeft}>
          <div className={styles.heroEyebrow}>
            <CalendarCheck size={13} aria-hidden="true" />
            <span>Reservas Nebula · Salón y Barra</span>
          </div>
          <h1 className={styles.heroTitle}>
            Reservá tu <span className={styles.heroTitleAccent}>Mesa</span>
          </h1>
          <p className={styles.heroSubtitle}>
            Confirmación inmediata sin seña previa. Elegí fecha, ambiente y horario.
          </p>
        </div>

        <nav className={styles.stepperTrack} aria-label="Progreso de reserva">
          {STEPS.map((step) => {
            const done = isStepDone(step.id) && currentStep !== step.id;
            const active = currentStep === step.id;
            const clickable = Boolean(onStepClick && (done || step.id < 2 || hasSlot));

            return (
              <button
                key={step.id}
                type="button"
                disabled={!clickable}
                onClick={() => clickable && onStepClick?.(step.id)}
                className={`${styles.stepPill} ${active ? styles.stepPillActive : ""} ${
                  done ? styles.stepPillDone : ""
                } ${clickable ? styles.stepPillClickable : ""}`}
              >
                <span className={styles.stepNum}>
                  {done ? <Check size={12} strokeWidth={3} aria-hidden="true" /> : step.id + 1}
                </span>
                <span>{step.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
