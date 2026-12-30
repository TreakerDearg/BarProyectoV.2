"use client";

import {
  Users,
  Plus,
  Minus,
  Armchair,
  Compass,
  Wine,
  Sun,
  Check,
} from "lucide-react";
import type { PreferredZone } from "@/hooks/useReservationLogic";
import styles from "../Reservas.module.css";

interface NewGuestSelectorProps {
  value: number;
  preferredZone: PreferredZone;
  onChange: (value: number) => void;
  onZoneChange: (zone: PreferredZone) => void;
  min?: number;
  max?: number;
}

const QUICK_PRESETS = [2, 4, 6, 8];

const ZONES: Array<{
  id: PreferredZone;
  name: string;
  desc: string;
  icon: typeof Armchair;
}> = [
  {
    id: "indoor",
    name: "Salón Interior",
    desc: "Ambiente íntimo, iluminación cálida y lounge",
    icon: Armchair,
  },
  {
    id: "outdoor",
    name: "Terraza Exterior",
    desc: "Mesas al aire libre ideales para la noche",
    icon: Sun,
  },
  {
    id: "bar",
    name: "Barra VIP",
    desc: "Frente a nuestros bartenders de autor",
    icon: Wine,
  },
];

export function NewGuestSelector({
  value,
  preferredZone,
  onChange,
  onZoneChange,
  min = 1,
  max = 20,
}: NewGuestSelectorProps) {
  return (
    <div className={styles.guestsAndZoneBlock}>
      {/* Stepper de comensales */}
      <div className={styles.guestControlBar}>
        <div className={styles.guestMeta}>
          <h4>
            <Users size={16} className={styles.sectionIcon} aria-hidden="true" />
            Cantidad de personas
          </h4>
          <p>Ajustá comensales para calcular las mesas disponibles</p>
        </div>

        <div className={styles.guestControlsRight}>
          <div className={styles.guestQuickPresets} aria-label="Accesos rápidos">
            {QUICK_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onChange(preset)}
                className={`${styles.presetBtn} ${
                  value === preset ? styles.presetBtnActive : ""
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <div className={styles.guestStepper}>
            <button
              type="button"
              onClick={() => onChange(Math.max(min, value - 1))}
              disabled={value <= min}
              className={styles.stepperBtn}
              aria-label="Restar una persona"
            >
              <Minus size={16} />
            </button>

            <span className={styles.stepperCount}>{value}</span>

            <button
              type="button"
              onClick={() => onChange(Math.min(max, value + 1))}
              disabled={value >= max}
              className={styles.stepperBtn}
              aria-label="Sumar una persona"
            >
              <Plus size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Selector visual de Zona Preferida */}
      <div>
        <div className={styles.zoneHeading}>
          <span className={styles.zoneHeadingTitle}>
            <Compass size={15} className={styles.sectionIcon} aria-hidden="true" />
            Ambiente / Zona preferida
          </span>
          <span className={styles.zoneHeadingHint}>Sujeto a disponibilidad</span>
        </div>

        <div className={styles.zoneGrid}>
          {ZONES.map((zone) => {
            const Icon = zone.icon;
            const selected = preferredZone === zone.id;
            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => onZoneChange(zone.id)}
                className={`${styles.zoneCard} ${
                  selected ? styles.zoneCardSelected : ""
                }`}
              >
                <div className={styles.zoneCardTop}>
                  <span className={styles.zoneIconBox}>
                    <Icon size={16} />
                  </span>
                  <span className={styles.zoneCheckDot}>
                    <Check size={11} strokeWidth={3} />
                  </span>
                </div>
                <span className={styles.zoneName}>{zone.name}</span>
                <span className={styles.zoneDesc}>{zone.desc}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
