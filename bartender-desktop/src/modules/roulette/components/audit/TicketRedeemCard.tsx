import { useState } from "react";
import { Ticket, CheckCircle2, AlertCircle } from "lucide-react";
import { redeemRouletteTicket } from "../../services/rouletteService";
import type { RedeemTicketResponse } from "../../types/roulette";
import RarityBadge from "../RarityBadge";

interface TicketRedeemCardProps {
  onRedeemed?: () => void;
}

export default function TicketRedeemCard({ onRedeemed }: TicketRedeemCardProps) {
  const [ticketInput, setTicketInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<RedeemTicketResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = ticketInput.trim();
    if (!trimmed) {
      setErrorMsg("Pega el código JSON del ticket VIP para validarlo.");
      return;
    }

    setSubmitting(true);
    setResult(null);
    setErrorMsg(null);
    try {
      const res = await redeemRouletteTicket(trimmed);
      setResult(res);
      setTicketInput("");
      onRedeemed?.();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "No se pudo validar el ticket.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] p-4 sm:p-5 space-y-3 shadow-[var(--dash-shadow-card)]">
      <div className="flex items-center gap-2 border-b border-[var(--dash-border)] pb-3">
        <Ticket size={16} className="text-[var(--dash-gold)]" aria-hidden="true" />
        <div>
          <h3 className="text-sm font-semibold text-[var(--dash-text)]">Canjear ticket VIP</h3>
          <p className="text-xs text-[var(--dash-text-muted)]">
            Valida tickets firmados generados por la app móvil del cliente.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-2.5">
        <label htmlFor="vip-ticket-input" className="sr-only">
          Código del ticket VIP
        </label>
        <textarea
          id="vip-ticket-input"
          rows={3}
          value={ticketInput}
          onChange={(e) => setTicketInput(e.target.value)}
          placeholder='{"drinkId":"...","rarity":"EPIC","sig":"..."}'
          className="w-full px-3 py-2 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs font-mono text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dash-gold)]"
        />
        <button
          type="submit"
          disabled={submitting}
          className="w-full min-h-[38px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[var(--dash-radius-control)] bg-[var(--dash-gold)] text-[#09090B] text-xs font-semibold hover:brightness-105 disabled:opacity-50"
        >
          <Ticket size={14} aria-hidden="true" />
          <span>{submitting ? "Validando..." : "Validar y canjear ticket"}</span>
        </button>
      </form>

      {result && (
        <div className="rounded-[var(--dash-radius-control)] border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] p-3 flex items-start gap-2.5">
          <CheckCircle2 size={16} className="text-[var(--dash-success-text)] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-semibold text-[var(--dash-success-text)]">Ticket válido y canjeado</p>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-medium text-[var(--dash-text)] capitalize">
                {result.drink.name || result.drink.id}
              </span>
              <RarityBadge rarity={result.drink.rarity} size="sm" />
            </div>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-[var(--dash-radius-control)] border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] p-3 flex items-start gap-2">
          <AlertCircle size={15} className="text-[var(--dash-danger-text)] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-xs font-medium text-[var(--dash-danger-text)]">{errorMsg}</p>
        </div>
      )}
    </section>
  );
}
