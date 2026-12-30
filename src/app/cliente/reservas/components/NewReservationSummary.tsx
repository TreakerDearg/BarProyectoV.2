"use client";

import {
  Calendar,
  Clock,
  Users,
  User,
  MapPin,
  PartyPopper,
  CheckCircle2,
  ArrowRight,
  Loader2,
  AlertCircle,
} from "lucide-react";
import type { PreferredZone } from "@/hooks/useReservationLogic";
import styles from "../Reservas.module.css";

interface NewReservationSummaryProps {
  date: string;
  startIso: string;
  endIso: string;
  guests: number;
  preferredZone: PreferredZone;
  customerName: string;
  customerPhone: string;
  occasion: string;
  dietaryCount: number;
  loading: boolean;
  error: string | null;
  onConfirm: () => void;
}

const ZONE_LABELS: Record<PreferredZone, string> = {
  indoor: "Salón Interior",
  outdoor: "Terraza Exterior",
  bar: "Barra VIP",
};

export function NewReservationSummary({
  date,
  startIso,
  endIso,
  guests,
  preferredZone,
  customerName,
  customerPhone,
  occasion,
  dietaryCount,
  loading,
  error,
  onConfirm,
}: NewReservationSummaryProps) {
  const formattedDate = date
    ? new Date(`${date}T12:00:00`).toLocaleDateString("es-AR", {
        weekday: "short",
        day: "numeric",
        month: "long",
      })
    : "Sin seleccionar";

  const formatTime = (iso: string) => {
    if (!iso) return "";
    return new Date(iso).toLocaleTimeString("es-AR", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  };

  const formattedRange = startIso
    ? endIso
      ? `${formatTime(startIso)} - ${formatTime(endIso)} hs`
      : `${formatTime(startIso)} hs`
    : null;

  const hasSlot = Boolean(startIso && endIso);
  const hasContact = Boolean(customerName.trim() && customerPhone.trim());
  const canConfirm = hasSlot && hasContact;

  const missingHint = !hasSlot
    ? "Paso pendiente: elegí un horario disponible"
    : !hasContact
    ? "Paso pendiente: completá nombre completo y teléfono"
    : null;

  return (
    <aside className={styles.vipPassCard} aria-label="Pase de reserva en vivo">
      <div className={styles.vipPassTopStrip} aria-hidden="true" />
      <div className={styles.vipPassBody}>
        <div className={styles.vipPassHeader}>
          <span className={styles.vipPassEyebrow}>Pase de Reserva</span>
          <span className={styles.vipPassLiveTag}>En vivo</span>
        </div>

        <div className={styles.vipRows}>
          <div className={styles.vipRow}>
            <span className={styles.vipRowLabel}>
              <Calendar size={14} className={styles.sectionIcon} aria-hidden="true" />
              Fecha
            </span>
            <span className={styles.vipRowValue}>{formattedDate}</span>
          </div>

          <div className={styles.vipRow}>
            <span className={styles.vipRowLabel}>
              <Clock size={14} className={styles.sectionIcon} aria-hidden="true" />
              Horario
            </span>
            <span
              className={`${styles.vipRowValue} ${
                !formattedRange ? styles.vipRowPending : ""
              }`}
            >
              {formattedRange ?? "Elegir horario"}
            </span>
          </div>

          <div className={styles.vipRow}>
            <span className={styles.vipRowLabel}>
              <Users size={14} className={styles.sectionIcon} aria-hidden="true" />
              Comensales
            </span>
            <span className={styles.vipRowValue}>
              {guests} {guests === 1 ? "persona" : "personas"}
            </span>
          </div>

          <div className={styles.vipRow}>
            <span className={styles.vipRowLabel}>
              <MapPin size={14} className={styles.sectionIcon} aria-hidden="true" />
              Zona
            </span>
            <span className={styles.vipRowValue}>
              {ZONE_LABELS[preferredZone]}
            </span>
          </div>

          {customerName.trim() && (
            <div className={styles.vipRow}>
              <span className={styles.vipRowLabel}>
                <User size={14} className={styles.sectionIcon} aria-hidden="true" />
                Titular
              </span>
              <span className={styles.vipRowValue}>{customerName.trim()}</span>
            </div>
          )}

          {occasion && (
            <div className={styles.vipRow}>
              <span className={styles.vipRowLabel}>
                <PartyPopper size={14} className={styles.sectionIcon} aria-hidden="true" />
                Ocasión
              </span>
              <span className={styles.vipRowValue}>{occasion}</span>
            </div>
          )}

          {dietaryCount > 0 && (
            <div className={styles.vipRow}>
              <span className={styles.vipRowLabel}>Alergias / Dieta</span>
              <span
                className="text-xs font-bold px-2 py-0.5 rounded-full"
                style={{
                  background: "var(--gold-soft)",
                  color: "var(--gold-light)",
                  border: "1px solid var(--border-gold)",
                }}
              >
                {dietaryCount} aviso{dietaryCount > 1 ? "s" : ""} a cocina
              </span>
            </div>
          )}
        </div>

        <div className={styles.ticketDivider} />

        <div className={styles.perksList}>
          <div className={styles.perkItem}>
            <CheckCircle2 size={14} className={styles.perkIcon} aria-hidden="true" />
            <span>Confirmación inmediata sin seña</span>
          </div>
          <div className={styles.perkItem}>
            <CheckCircle2 size={14} className={styles.perkIcon} aria-hidden="true" />
            <span>15 min de tolerancia en tu llegada</span>
          </div>
          <div className={styles.perkItem}>
            <CheckCircle2 size={14} className={styles.perkIcon} aria-hidden="true" />
            <span>Preferencias y alergias notificadas al bar</span>
          </div>
        </div>

        {error && (
          <div className={styles.errorAlert} role="alert">
            <AlertCircle size={15} aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          onClick={onConfirm}
          disabled={!canConfirm || loading}
          className={styles.confirmBtn}
        >
          {loading ? (
            <>
              <Loader2 size={18} className="animate-spin" aria-hidden="true" />
              <span>Confirmando reserva...</span>
            </>
          ) : (
            <>
              <span>Confirmar Reserva</span>
              <ArrowRight size={17} aria-hidden="true" />
            </>
          )}
        </button>

        {missingHint && !loading && (
          <p className={styles.missingHint}>{missingHint}</p>
        )}
      </div>
    </aside>
  );
}
