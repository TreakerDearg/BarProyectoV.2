import { useEffect, useState } from "react";
import { X, MessageCircle, Copy, Check, ExternalLink } from "lucide-react";
import type { Reservation } from "../../types/reservation";
import {
  formatPersonName,
  formatReservationFullDate,
  formatReservationHour,
  getReservationId,
  getReservationTableLabel,
} from "../../utils/reservationFormatters";

interface WhatsappModalProps {
  reservation: Reservation | null;
  onClose: () => void;
}

type TemplateKey = "confirm" | "reminder" | "ready";

function buildMessage(r: Reservation, template: TemplateKey): string {
  const name = formatPersonName(r.customerName);
  const dateLabel = formatReservationFullDate(r.startTime);
  const hourLabel = formatReservationHour(r.startTime);
  const tableLabel = getReservationTableLabel(r, true);
  const party = `${r.guests} ${r.guests === 1 ? "persona" : "personas"}`;

  if (template === "ready") {
    return `Hola ${name}, ya tenemos tu mesa lista (${tableLabel}) para ${party}. Te esperamos cuando quieras.`;
  }
  if (template === "reminder") {
    return `Hola ${name}, te recordamos tu reserva para hoy a las ${hourLabel} (${party}, ${tableLabel}). Si surge algún imprevisto avísanos por aquí.`;
  }
  return `Hola ${name}, confirmamos tu reserva para el ${dateLabel} a las ${hourLabel} (${party}, ${tableLabel}). Ante cualquier cambio nos escribes por este medio.`;
}

export default function WhatsappModal({ reservation, onClose }: WhatsappModalProps) {
  if (!reservation) return null;
  return (
    <WhatsappModalContent
      key={getReservationId(reservation) || reservation.customerPhone}
      reservation={reservation}
      onClose={onClose}
    />
  );
}

function WhatsappModalContent({
  reservation,
  onClose,
}: {
  reservation: Reservation;
  onClose: () => void;
}) {
  const [template, setTemplate] = useState<TemplateKey>("confirm");
  const [message, setMessage] = useState(() => buildMessage(reservation, "confirm"));
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const cleanPhone = (reservation.customerPhone || "").replace(/[^0-9]/g, "");
  const whatsappUrl = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(
    message
  )}`;

  const handleSelectTemplate = (key: TemplateKey) => {
    setTemplate(key);
    setMessage(buildMessage(reservation, key));
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Silencio seguro si el portapapeles no está disponible
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="whatsapp-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--dash-border)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)] flex items-center justify-center">
              <MessageCircle size={16} />
            </div>
            <div>
              <h2
                id="whatsapp-modal-title"
                className="text-sm font-semibold text-[var(--dash-text)]"
              >
                Mensaje a {formatPersonName(reservation.customerName)}
              </h2>
              <p className="text-[11px] text-[var(--dash-text-muted)] tabular-nums">
                {reservation.customerPhone || "Sin número"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="p-1.5 rounded-lg text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-surface-subtle)]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-3.5">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "confirm", label: "Confirmación" },
                { id: "reminder", label: "Recordatorio" },
                { id: "ready", label: "Mesa lista" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectTemplate(opt.id)}
                className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
                  template === opt.id
                    ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                    : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <textarea
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full p-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-sm text-[var(--dash-text)] focus:outline-none focus:border-[var(--dash-gold-border)] resize-none"
          />

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] transition-colors"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "Copiado" : "Copiar texto"}
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90 transition-opacity ${
                !cleanPhone ? "pointer-events-none opacity-40" : ""
              }`}
            >
              Abrir WhatsApp
              <ExternalLink size={13} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
