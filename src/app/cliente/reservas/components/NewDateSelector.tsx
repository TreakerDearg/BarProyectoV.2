"use client";

import { Calendar as CalendarIcon, CalendarDays } from "lucide-react";
import { getTodayLocalDate } from "@/hooks/useReservationLogic";
import styles from "../Reservas.module.css";

interface NewDateSelectorProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

interface DayOption {
  dateStr: string;
  dayName: string;
  dayNum: string;
  month: string;
}

function getNext7Days(): DayOption[] {
  const days: DayOption[] = [];
  const base = new Date();
  base.setHours(12, 0, 0, 0);

  for (let i = 0; i < 7; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);

    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const dateStr = `${y}-${m}-${day}`;

    const dayName =
      i === 0
        ? "Hoy"
        : i === 1
        ? "Mañana"
        : d.toLocaleDateString("es-AR", { weekday: "short" });

    days.push({
      dateStr,
      dayName,
      dayNum: String(d.getDate()),
      month: d.toLocaleDateString("es-AR", { month: "short" }).replace(".", ""),
    });
  }

  return days;
}

export function NewDateSelector({
  selectedDate,
  onSelectDate,
}: NewDateSelectorProps) {
  const days = getNext7Days();
  const todayStr = getTodayLocalDate();
  const isSelectedInNext7 = days.some((d) => d.dateStr === selectedDate);

  const formattedCustomDate =
    selectedDate && !isSelectedInNext7
      ? new Date(`${selectedDate}T12:00:00`).toLocaleDateString("es-AR", {
          weekday: "long",
          day: "numeric",
          month: "long",
        })
      : null;

  return (
    <div>
      <div className={styles.dateRowHeader}>
        <div className={styles.sectionTitleGroup}>
          <span className={styles.sectionStepBadge}>01</span>
          <div>
            <h2 className={styles.sectionTitle}>
              <CalendarIcon size={18} className={styles.sectionIcon} aria-hidden="true" />
              ¿Cuándo querés venir?
            </h2>
            <p className={styles.sectionSubtitle}>
              Elegí una fecha para ver disponibilidad en vivo
            </p>
          </div>
        </div>

        <label className={styles.customDateLabel} title="Elegir otra fecha en calendario">
          <CalendarDays size={15} className={styles.sectionIcon} aria-hidden="true" />
          <span>Otra fecha</span>
          <input
            type="date"
            min={todayStr}
            value={selectedDate || todayStr}
            onChange={(e) => {
              if (e.target.value) onSelectDate(e.target.value);
            }}
            className={styles.customDateInputHidden}
          />
        </label>
      </div>

      <div className={styles.dateGrid}>
        {days.map((day) => {
          const isSelected = selectedDate === day.dateStr;
          return (
            <button
              key={day.dateStr}
              type="button"
              onClick={() => onSelectDate(day.dateStr)}
              className={`${styles.dateCard} ${
                isSelected ? styles.dateCardSelected : ""
              }`}
            >
              <span className={styles.dateWeekday}>{day.dayName}</span>
              <span className={styles.dateNumber}>{day.dayNum}</span>
              <span className={styles.dateMonth}>{day.month}</span>
            </button>
          );
        })}
      </div>

      {formattedCustomDate && (
        <div className={styles.customDateSelectedBanner}>
          <span>Fecha personalizada seleccionada: {formattedCustomDate}</span>
          <button
            type="button"
            onClick={() => onSelectDate(todayStr)}
            className={styles.editActionBtn}
          >
            Volver a hoy
          </button>
        </div>
      )}
    </div>
  );
}
