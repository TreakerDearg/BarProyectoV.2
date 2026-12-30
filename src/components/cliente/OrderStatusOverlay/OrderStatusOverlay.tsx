"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Check,
  CheckCircle2,
  Clock,
  Flame,
  Loader2,
  MapPin,
  Store,
  UtensilsCrossed,
  X,
} from "lucide-react";
import styles from "./OrderStatusOverlay.module.css";

export type OrderOverlayPhase = "sending" | "pending" | "in-progress" | "completed";

export interface OrderReceiptItem {
  name: string;
  quantity: number;
  price: number;
}

export interface OrderReceiptData {
  orderId?: string;
  createdAt?: string;
  deliveryMode: "table" | "bar";
  tableCode?: string | null;
  items: OrderReceiptItem[];
  subtotal: number;
  discountTotal: number;
  tipAmount: number;
  total: number;
}

interface Props {
  phase: OrderOverlayPhase | null;
  orderId?: string;
  receipt?: OrderReceiptData | null;
  onDismiss: () => void;
}

function fmtPrice(n: number) {
  return n.toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  });
}

function fmtTime(iso?: string) {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

const PHASE_COPY = {
  pending: {
    headline: "¡Comanda recibida!",
    sub: "El equipo ya tiene tu pedido en pantalla y comenzará en breve.",
    badge: "RECIBIDO",
    action: "Entendido",
    mod: styles.tonePending,
  },
  "in-progress": {
    headline: "En preparación",
    sub: "Barra y cocina están preparando tus productos con cuidado.",
    badge: "PREPARANDO",
    action: "Seguir esperando",
    mod: styles.tonePrep,
  },
  completed: {
    headline: "¡Listo!",
    subTable: "Tu pedido está listo. El mozo lo llevará a tu mesa.",
    subBar: "Tu pedido está listo en la barra. Acércate para retirarlo.",
    badge: "LISTO",
    action: "Confirmar retiro",
    mod: styles.toneDone,
  },
} as const;

export function OrderStatusOverlay({ phase, orderId, receipt, onDismiss }: Props) {
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!phase || phase === "sending") return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDismiss();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [phase, onDismiss]);

  useEffect(() => {
    if (!phase) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [phase]);

  const effectiveOrderId = receipt?.orderId || orderId;
  const orderCode = effectiveOrderId ? effectiveOrderId.slice(-6).toUpperCase() : "ACTIVA";
  const isBar = receipt?.deliveryMode === "bar";

  return (
    <AnimatePresence>
      {phase && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-live="assertive"
          aria-label={phase === "sending" ? "Enviando tu comanda" : PHASE_COPY[phase].headline}
          className={styles.backdrop}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={() => {
            if (phase !== "sending") onDismiss();
          }}
        >
          {phase === "sending" ? (
            <motion.div
              key="sending"
              className={styles.sendingCard}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -8 }}
              transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={styles.sendingHeader}>
                <span className={styles.sendingKicker}>Nebula Bar &amp; Cocina</span>
                <span className={styles.sendingStatusDot}>
                  <span className={styles.liveDot} aria-hidden="true" />
                  En curso
                </span>
              </div>

              <div className={styles.sendingVisual} aria-hidden="true">
                <div className={styles.sendingPulseRing}>
                  <Loader2 size={28} className="animate-spin" />
                </div>
              </div>

              <div className={styles.sendingText}>
                <h2 className={styles.sendingTitle}>Enviando tu comanda...</h2>
                <p className={styles.sendingSub}>
                  Registrando tus productos y avisando a barra y cocina.
                </p>
              </div>

              <div className={styles.progressTrack} aria-hidden="true">
                <motion.div
                  className={styles.progressFill}
                  initial={{ scaleX: 0.12 }}
                  animate={{ scaleX: 0.86 }}
                  transition={{ duration: 1.6, ease: [0.23, 1, 0.32, 1] }}
                />
              </div>

              <ul className={styles.sendingSteps}>
                <li className={`${styles.sendingStep} ${styles.stepDone}`}>
                  <CheckCircle2 size={14} aria-hidden="true" />
                  <span>Productos revisados</span>
                </li>
                <li className={`${styles.sendingStep} ${styles.stepActive}`}>
                  <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                  <span>Transmitiendo a barra y cocina</span>
                </li>
                <li className={styles.sendingStep}>
                  <Clock size={14} aria-hidden="true" />
                  <span>Esperando confirmación</span>
                </li>
              </ul>
            </motion.div>
          ) : (
            (() => {
              const cfg = PHASE_COPY[phase];
              const subText =
                phase === "completed"
                  ? isBar
                    ? PHASE_COPY.completed.subBar
                    : PHASE_COPY.completed.subTable
                  : PHASE_COPY[phase].sub;

              return (
                <motion.div
                  key={`receipt-${phase}`}
                  className={`${styles.splitCard} ${cfg.mod}`}
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 18 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
                  transition={{ duration: 0.32, ease: [0.23, 1, 0.32, 1] }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={onDismiss}
                    className={styles.closeBtn}
                    aria-label="Cerrar ticket"
                  >
                    <X size={18} aria-hidden="true" />
                  </button>

                  {/* Columna izquierda: estado editorial */}
                  <div className={styles.leftPane}>
                    <motion.div
                      className={styles.statusIconWrap}
                      initial={reduceMotion ? undefined : { scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.35, delay: 0.08, ease: [0.23, 1, 0.32, 1] }}
                    >
                      {phase === "completed" ? (
                        <Check size={34} strokeWidth={2.6} aria-hidden="true" />
                      ) : phase === "in-progress" ? (
                        <Flame size={34} strokeWidth={2.1} aria-hidden="true" />
                      ) : (
                        <UtensilsCrossed size={32} strokeWidth={2.1} aria-hidden="true" />
                      )}
                    </motion.div>

                    <div className={styles.leftCopy}>
                      <h2 className={styles.leftHeadline}>{cfg.headline}</h2>
                      <p className={styles.leftSub}>{subText}</p>
                    </div>

                    <div className={styles.deliveryTag}>
                      {isBar ? (
                        <>
                          <Store size={13} aria-hidden="true" />
                          <span>Retiro en barra</span>
                        </>
                      ) : (
                        <>
                          <MapPin size={13} aria-hidden="true" />
                          <span>
                            Mesa{receipt?.tableCode ? ` · código ${receipt.tableCode}` : ""}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Columna derecha: recibo en papel crema dentado */}
                  <div className={styles.rightPane}>
                    <div className={styles.paperReceipt}>
                      <div className={styles.receiptHead}>
                        <div>
                          <p className={styles.receiptOrder}>ORDEN #{orderCode}</p>
                          <p className={styles.receiptDate}>{fmtTime(receipt?.createdAt)}</p>
                        </div>
                        <div className={styles.receiptStatusWrap}>
                          <span className={styles.receiptStatusLabel}>ESTADO</span>
                          <span className={styles.receiptStatusBadge}>{cfg.badge}</span>
                        </div>
                      </div>

                      {receipt && receipt.items.length > 0 ? (
                        <ul className={styles.receiptItems}>
                          {receipt.items.map((item, idx) => (
                            <li key={`${item.name}-${idx}`} className={styles.receiptItemRow}>
                              <span className={styles.receiptItemName}>
                                {item.quantity}x {item.name}
                              </span>
                              <span className={styles.receiptItemPrice}>
                                {fmtPrice(item.price * item.quantity)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className={styles.receiptEmptyNote}>
                          Tu pedido está registrado y en seguimiento en vivo.
                        </p>
                      )}

                      {receipt && (
                        <div className={styles.receiptTotals}>
                          {receipt.discountTotal > 0 && (
                            <div className={styles.receiptSubRow}>
                              <span>Ahorro aplicado</span>
                              <span>-{fmtPrice(receipt.discountTotal)}</span>
                            </div>
                          )}
                          {receipt.tipAmount > 0 && (
                            <div className={styles.receiptSubRow}>
                              <span>Propina sugerida</span>
                              <span>{fmtPrice(receipt.tipAmount)}</span>
                            </div>
                          )}
                          <div className={styles.receiptTotalRow}>
                            <span>TOTAL</span>
                            <span>{fmtPrice(receipt.total)}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className={styles.rightActions}>
                      <button
                        type="button"
                        onClick={onDismiss}
                        className={styles.primaryAction}
                      >
                        {phase === "completed" && !isBar ? "Entendido" : cfg.action}
                      </button>

                      <Link
                        href="/cliente/carta"
                        onClick={onDismiss}
                        className={styles.secondaryAction}
                      >
                        Seguir viendo la carta
                      </Link>
                    </div>
                  </div>
                </motion.div>
              );
            })()
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
