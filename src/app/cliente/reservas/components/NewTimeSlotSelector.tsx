"use client";

import { Clock, CheckCircle2, CalendarPlus } from "lucide-react";
import type { ReservationSlotDTO } from "@/lib/api/bartender";
import styles from "../Reservas.module.css";

interface NewTimeSlotSelectorProps {
  date: string;
  guests: number;
  slots: ReservationSlotDTO[];
  loading: boolean;
  selectedStartIso: string;
  onSelectSlot: (startIso: string, endIso: string) => void;
  onSelectTomorrow?: () => void;
}

function formatSlotTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "--:--";
  return d.toLocaleTimeString("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function NewTimeSlotSelector({
  date,
  guests,
  slots,
  loading,
  selectedStartIso,
  onSelectSlot,
  onSelectTomorrow,
}: NewTimeSlotSelectorProps) {
  const availableCount = slots.filter((s) => s.available).length;

  return (
    <div>
      <div className={styles.sectionHeader}>
        <div className={styles.sectionTitleGroup}>
          <span className={styles.sectionStepBadge}>02</span>
          <div>
            <h2 className={styles.sectionTitle}>
              <Clock size={18} className={styles.sectionIcon} aria-hidden="true" />
              Horarios disponibles
            </h2>
            <p className={styles.sectionSubtitle}>
              Turnos de 90 min para {guests} {guests === 1 ? "persona" : "personas"}
            </p>
          </div>
        </div>

        <span className={styles.headerPillBadge}>
          <CheckCircle2 size={13} />
          {loading
            ? "Consultando…"
            : `${availableCount} turno${availableCount === 1 ? "" : "s"} libre${
                availableCount === 1 ? "" : "s"
              }`}
        </span>
      </div>

      {loading && slots.length === 0 ? (
        <div className={styles.slotsSkeletonGrid}>
          {Array.from({ length: 12 }, (_, idx) => (
            <div key={idx} className={styles.slotSkeleton} />
          ))}
        </div>
      ) : availableCount === 0 ? (
        <div className={styles.noSlotsBanner}>
          <div className={styles.noSlotsText}>
            No quedan horarios disponibles para esta fecha ({date}) y cantidad de
            personas. Probá reducir el grupo o ver el día siguiente.
          </div>
          {onSelectTomorrow && (
            <button
              type="button"
              onClick={onSelectTomorrow}
              className={styles.noSlotsBtn}
            >
              <CalendarPlus size={14} className="inline mr-1.5" />
              Ver horarios de mañana
            </button>
          )}
        </div>
      ) : (
        <div className={styles.slotsGrid}>
          {slots.map((slot) => {
            const isSelected = selectedStartIso === slot.startTime;
            const isLimited = slot.available && slot.tableCount <= 2;

            return (
              <button
                key={slot.startTime}
                type="button"
                disabled={!slot.available}
                onClick={() => onSelectSlot(slot.startTime, slot.endTime)}
                className={`${styles.slotBtn} ${
                  isSelected ? styles.slotBtnSelected : ""
                } ${!slot.available ? styles.slotBtnDisabled : ""}`}
              >
                <span className={styles.slotTime}>
                  {formatSlotTime(slot.startTime)} hs
                </span>
                <span
                  className={`${styles.slotCardStatus} ${
                    !slot.available
                      ? styles.slotCardStatusDisabled
                      : isLimited
                      ? styles.slotCardStatusLimited
                      : ""
                  }`}
                >
                  {!slot.available
                    ? "Completo"
                    : isLimited
                    ? `Últimas ${slot.tableCount}`
                    : "Disponible"}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
