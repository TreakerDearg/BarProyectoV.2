"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  Phone,
  Mail,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Check,
  AlertTriangle,
  Users,
  PartyPopper,
  ShieldCheck,
} from "lucide-react";
import {
  DIETARY_OPTIONS,
  type GuestDietaryEntry,
  type DietaryRestriction,
} from "@/lib/types/reservation";
import { getDietaryIcon } from "@/lib/utils/dietaryIcons";
import styles from "../Reservas.module.css";

interface NewReservationFormProps {
  values: {
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    occasion: string;
    notes: string;
  };
  guests: number;
  guestDietaryRestrictions: GuestDietaryEntry[];
  onChange: (
    field: "customerName" | "customerPhone" | "customerEmail" | "occasion" | "notes",
    value: string
  ) => void;
  onDietaryChange: (index: number, entry: GuestDietaryEntry) => void;
  onSubmit: () => void;
}

const OCCASION_OPTIONS = [
  { value: "", label: "Cena / Salida casual" },
  { value: "Cumpleaños", label: "Cumpleaños" },
  { value: "Aniversario", label: "Aniversario / Cita especial" },
  { value: "After Office", label: "After Office / Tragos" },
  { value: "Reunión con amigos", label: "Reunión con amigos" },
  { value: "Celebración corporativa", label: "Celebración / Equipo" },
];

function GuestDietarySelector({
  index,
  entry,
  onChange,
}: {
  index: number;
  entry: GuestDietaryEntry;
  onChange: (e: GuestDietaryEntry) => void;
}) {
  const [open, setOpen] = useState(false);
  const safeEntry = {
    guestName: entry?.guestName ?? "",
    restrictions: Array.isArray(entry?.restrictions) ? entry.restrictions : [],
    notes: entry?.notes ?? "",
  };

  const toggleRestriction = (value: DietaryRestriction) => {
    const next = safeEntry.restrictions.includes(value)
      ? safeEntry.restrictions.filter((r) => r !== value)
      : [...safeEntry.restrictions, value];
    onChange({ ...safeEntry, restrictions: next });
  };

  const hasRestrictions = safeEntry.restrictions.length > 0;
  const guestLabel = safeEntry.guestName.trim() || `Invitado ${index + 1}`;

  return (
    <div className={styles.guestCard}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={styles.guestCardHeader}
      >
        <div className={styles.guestIdentity}>
          <span className={styles.guestNumBadge}>{index + 1}</span>
          <div>
            <p className="text-sm font-semibold m-0">{guestLabel}</p>
            <span
              className="text-xs"
              style={{
                color: hasRestrictions ? "var(--gold-light)" : "var(--text-muted)",
              }}
            >
              {hasRestrictions
                ? `${safeEntry.restrictions.length} restricción${
                    safeEntry.restrictions.length > 1 ? "es" : ""
                  }`
                : "Sin restricciones"}
            </span>
          </div>
        </div>
        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-white/5"
          >
            <div className="p-3 space-y-2.5">
              <input
                type="text"
                value={safeEntry.guestName}
                onChange={(e) =>
                  onChange({ ...safeEntry, guestName: e.target.value })
                }
                placeholder={`Nombre del invitado ${index + 1} (opcional)`}
                className={styles.input}
                style={{ paddingLeft: "0.85rem", height: "40px" }}
              />

              <div className={styles.guestRestrictionsGrid}>
                {DIETARY_OPTIONS.map((opt) => {
                  const active = safeEntry.restrictions.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => toggleRestriction(opt.value)}
                      className={`${styles.dietPillBtn} ${
                        active ? styles.dietPillBtnActive : ""
                      }`}
                    >
                      {getDietaryIcon(opt.iconName, 13)}
                      <span>{opt.label}</span>
                      {active && <Check size={12} />}
                    </button>
                  );
                })}
              </div>

              <input
                type="text"
                value={safeEntry.notes}
                onChange={(e) =>
                  onChange({ ...safeEntry, notes: e.target.value })
                }
                placeholder="Detalle de alergia o nota para cocina…"
                className={styles.input}
                style={{ paddingLeft: "0.85rem", height: "38px" }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function NewReservationForm({
  values,
  guests,
  guestDietaryRestrictions,
  onChange,
  onDietaryChange,
  onSubmit,
}: NewReservationFormProps) {
  const [showDietary, setShowDietary] = useState(false);

  const safeGuests = Math.max(1, Number.isFinite(guests) ? guests : 1);
  const dietaryEntries = Array.isArray(guestDietaryRestrictions)
    ? guestDietaryRestrictions
    : [];

  const totalRestrictions = dietaryEntries.reduce(
    (sum, g) => sum + (Array.isArray(g?.restrictions) ? g.restrictions.length : 0),
    0
  );

  const guestsWithRestrictions = dietaryEntries.filter(
    (g) => Array.isArray(g?.restrictions) && g.restrictions.length > 0
  ).length;

  return (
    <div>
      <div className={styles.sectionHeader}>
        <div className={styles.sectionTitleGroup}>
          <span className={styles.sectionStepBadge}>03</span>
          <div>
            <h2 className={styles.sectionTitle}>Tus datos y preferencias</h2>
            <p className={styles.sectionSubtitle}>
              Dejanos un contacto para confirmar tu mesa al instante
            </p>
          </div>
        </div>

        <span className={styles.headerPillBadge}>
          <ShieldCheck size={13} />
          Reserva sin seña
        </span>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className={styles.formGrid}
      >
        {/* Fila 1: Nombre completo + Teléfono */}
        <div className={styles.field}>
          <label htmlFor="res-name" className={styles.fieldLabel}>
            Nombre completo *
          </label>
          <div className={styles.inputWrap}>
            <User size={16} className={styles.inputIcon} />
            <input
              id="res-name"
              type="text"
              value={values.customerName}
              onChange={(e) => onChange("customerName", e.target.value)}
              placeholder="Ej: Martín González"
              required
              className={styles.input}
            />
          </div>
        </div>

        <div className={styles.field}>
          <label htmlFor="res-phone" className={styles.fieldLabel}>
            Teléfono / WhatsApp *
          </label>
          <div className={styles.inputWrap}>
            <Phone size={16} className={styles.inputIcon} />
            <input
              id="res-phone"
              type="tel"
              value={values.customerPhone}
              onChange={(e) => onChange("customerPhone", e.target.value)}
              placeholder="+54 9 11 0000-0000"
              required
              className={styles.input}
            />
          </div>
        </div>

        {/* Fila 2 equilibrada: Email + Ocasión especial */}
        <div className={styles.field}>
          <label htmlFor="res-email" className={styles.fieldLabel}>
            Email (opcional)
          </label>
          <div className={styles.inputWrap}>
            <Mail size={16} className={styles.inputIcon} />
            <input
              id="res-email"
              type="email"
              value={values.customerEmail}
              onChange={(e) => onChange("customerEmail", e.target.value)}
              placeholder="tu@email.com"
              className={styles.input}
            />
          </div>
        </div>

        <div className={styles.field}>
          <label htmlFor="res-occasion" className={styles.fieldLabel}>
            Ocasión especial
          </label>
          <div className={styles.inputWrap}>
            <PartyPopper size={16} className={styles.inputIcon} />
            <select
              id="res-occasion"
              value={values.occasion}
              onChange={(e) => onChange("occasion", e.target.value)}
              className={styles.select}
            >
              {OCCASION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown
              size={15}
              className="absolute right-3 text-gray-400 pointer-events-none"
            />
          </div>
        </div>

        {/* Fila 3: Comentario adicional */}
        <div className={`${styles.field} ${styles.fieldWide}`}>
          <label htmlFor="res-notes" className={styles.fieldLabel}>
            Comentario adicional
          </label>
          <div className={styles.inputWrap}>
            <MessageSquare size={16} className={styles.textareaIcon} />
            <textarea
              id="res-notes"
              value={values.notes}
              onChange={(e) => onChange("notes", e.target.value)}
              placeholder="Mesa tranquila, cochecito, sorpresa, preferencia especial…"
              rows={3}
              className={styles.textarea}
            />
          </div>
        </div>

        {/* Fila 4: Restricciones dietéticas */}
        <div className={`${styles.dietaryBox} ${styles.fieldWide}`}>
          <button
            type="button"
            onClick={() => setShowDietary((v) => !v)}
            className={styles.dietaryToggle}
          >
            <div className={styles.dietaryIntro}>
              <div className={styles.dietaryIcon}>
                <AlertTriangle size={16} />
              </div>
              <div>
                <p className={styles.dietaryTitle}>
                  Restricciones dietéticas / Alergias
                </p>
                <span className={styles.dietarySub}>
                  {totalRestrictions > 0
                    ? `${totalRestrictions} restricción${
                        totalRestrictions > 1 ? "es" : ""
                      } en ${guestsWithRestrictions} invitado${
                        guestsWithRestrictions !== 1 ? "s" : ""
                      }`
                    : "Opcional · Avisamos a cocina y barra antes de tu llegada"}
                </span>
              </div>
            </div>

            {showDietary ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          <AnimatePresence>
            {showDietary && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25 }}
                className={styles.dietaryBody}
              >
                <div className={styles.dietaryBodyInner}>
                  <p
                    className="text-xs flex items-center gap-1.5 m-0"
                    style={{ color: "var(--text-dim)" }}
                  >
                    <Users size={12} className={styles.sectionIcon} aria-hidden="true" />
                    Expandí cada invitado para registrar alergias o dietas
                  </p>
                  <div className={styles.dietaryGrid}>
                    {Array.from({ length: safeGuests }, (_, i) => (
                      <GuestDietarySelector
                        key={i}
                        index={i}
                        entry={
                          dietaryEntries[i] ?? {
                            guestName: "",
                            restrictions: [],
                            notes: "",
                          }
                        }
                        onChange={(entry) => onDietaryChange(i, entry)}
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </form>
    </div>
  );
}
