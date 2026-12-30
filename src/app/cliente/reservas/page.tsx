"use client";

import { useState } from "react";
import { Calendar, Clock, Users, MapPin, Pencil } from "lucide-react";
import {
  useReservationLogic,
  type PreferredZone,
} from "@/hooks/useReservationLogic";
import { NewReservationHero } from "./components/NewReservationHero";
import { NewDateSelector } from "./components/NewDateSelector";
import { NewGuestSelector } from "./components/NewGuestSelector";
import { NewTimeSlotSelector } from "./components/NewTimeSlotSelector";
import { NewReservationForm } from "./components/NewReservationForm";
import { NewReservationSummary } from "./components/NewReservationSummary";
import { NewReservationSuccess } from "./components/NewReservationSuccess";
import styles from "./Reservas.module.css";

const ZONE_LABELS: Record<PreferredZone, string> = {
  indoor: "Salón Interior",
  outdoor: "Terraza Exterior",
  bar: "Barra VIP",
};

export default function NewReservasPage() {
  const {
    state,
    setDate,
    setGuests,
    setPreferredZone,
    setFormValue,
    setStep,
    selectTimeSlot,
    submitReservation,
    resetReservation,
    updateGuestDietary,
  } = useReservationLogic();

  const [editingSchedule, setEditingSchedule] = useState(false);

  const {
    date,
    startIso,
    endIso,
    guests,
    preferredZone,
    slots,
    loadingAvailability,
    success,
    loading,
    error,
    guestDietaryRestrictions,
    createdReservation,
  } = state;

  const hasSlot = Boolean(startIso && endIso);
  const showSelectors = !hasSlot || editingSchedule;

  const dietaryCount = Array.isArray(guestDietaryRestrictions)
    ? guestDietaryRestrictions.reduce(
        (acc, g) => acc + (Array.isArray(g?.restrictions) ? g.restrictions.length : 0),
        0
      )
    : 0;

  const handleSelectTomorrow = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const y = tomorrow.getFullYear();
    const m = String(tomorrow.getMonth() + 1).padStart(2, "0");
    const d = String(tomorrow.getDate()).padStart(2, "0");
    setDate(`${y}-${m}-${d}`);
  };

  const handleStepClick = (stepId: number) => {
    setStep(stepId);
    if (stepId < 2) {
      setEditingSchedule(true);
    } else if (hasSlot) {
      setEditingSchedule(false);
    }
  };

  const formattedDateChip = date
    ? new Date(`${date}T12:00:00`).toLocaleDateString("es-AR", {
        weekday: "short",
        day: "numeric",
        month: "short",
      })
    : "";

  const formattedTimeChip = startIso
    ? new Date(startIso).toLocaleTimeString("es-AR", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
    : "";

  if (success) {
    return (
      <div className={styles.pageShell}>
        <div className={styles.ambientGlow} aria-hidden="true" />
        <NewReservationHero
          currentStep={2}
          hasSlot={true}
          hasCustomerInfo={true}
        />
        <NewReservationSuccess
          date={date}
          time={startIso}
          endTime={endIso}
          guests={guests}
          preferredZone={preferredZone}
          customerName={state.customerName}
          occasion={state.occasion}
          createdReservation={createdReservation}
          guestDietaryRestrictions={guestDietaryRestrictions}
          onReset={() => {
            setEditingSchedule(false);
            resetReservation();
          }}
        />
      </div>
    );
  }

  return (
    <div className={styles.pageShell}>
      <div className={styles.ambientGlow} aria-hidden="true" />

      <NewReservationHero
        currentStep={editingSchedule || !hasSlot ? (state.currentStep < 2 ? state.currentStep : 1) : 2}
        hasSlot={hasSlot}
        hasCustomerInfo={Boolean(state.customerName.trim() && state.customerPhone.trim())}
        onStepClick={handleStepClick}
      />

      <main className={styles.splitContainer}>
        <div className={styles.flowColumn}>
          {hasSlot && !editingSchedule && (
            <div className={styles.compactEditBar}>
              <div className={styles.compactEditChips}>
                <span className={styles.compactChip}>
                  <Calendar size={14} className={styles.compactChipIcon} aria-hidden="true" />
                  {formattedDateChip}
                </span>
                <span className={`${styles.compactChip} ${styles.compactChipAccent}`}>
                  <Clock size={14} aria-hidden="true" />
                  {formattedTimeChip} hs
                </span>
                <span className={styles.compactChip}>
                  <Users size={14} className={styles.compactChipIcon} aria-hidden="true" />
                  {guests} pers.
                </span>
                <span className={styles.compactChip}>
                  <MapPin size={14} className={styles.compactChipIcon} aria-hidden="true" />
                  {ZONE_LABELS[preferredZone]}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setEditingSchedule(true)}
                className={styles.editActionBtn}
              >
                <Pencil size={13} aria-hidden="true" />
                <span>Cambiar fecha / turno</span>
              </button>
            </div>
          )}

          {showSelectors && (
            <>
              <section className={styles.sectionCard}>
                <NewDateSelector
                  selectedDate={date}
                  onSelectDate={(newDate) => {
                    setDate(newDate);
                    setStep(1);
                  }}
                />

                <div className={styles.subSectionDivider} />

                <NewGuestSelector
                  value={guests}
                  preferredZone={preferredZone}
                  onChange={(newGuests) => setGuests(newGuests)}
                  onZoneChange={(zone) => setPreferredZone(zone)}
                  min={1}
                  max={20}
                />
              </section>

              <section className={styles.sectionCard}>
                <NewTimeSlotSelector
                  date={date}
                  guests={guests}
                  slots={slots}
                  loading={loadingAvailability}
                  selectedStartIso={startIso}
                  onSelectSlot={(start, end) => {
                    setEditingSchedule(false);
                    void selectTimeSlot(start, end);
                  }}
                  onSelectTomorrow={handleSelectTomorrow}
                />
              </section>
            </>
          )}

          {hasSlot && (
            <section className={`${styles.sectionCard} ${styles.sectionCardHighlight}`}>
              <NewReservationForm
                values={{
                  customerName: state.customerName,
                  customerPhone: state.customerPhone,
                  customerEmail: state.customerEmail,
                  occasion: state.occasion,
                  notes: state.notes,
                }}
                guests={guests}
                guestDietaryRestrictions={guestDietaryRestrictions}
                onChange={setFormValue}
                onDietaryChange={updateGuestDietary}
                onSubmit={submitReservation}
              />
            </section>
          )}
        </div>

        <div className={styles.sidebarColumn}>
          <NewReservationSummary
            date={date}
            startIso={startIso}
            endIso={endIso}
            guests={guests}
            preferredZone={preferredZone}
            customerName={state.customerName}
            customerPhone={state.customerPhone}
            occasion={state.occasion}
            dietaryCount={dietaryCount}
            loading={loading}
            error={error}
            onConfirm={submitReservation}
          />
        </div>
      </main>
    </div>
  );
}
