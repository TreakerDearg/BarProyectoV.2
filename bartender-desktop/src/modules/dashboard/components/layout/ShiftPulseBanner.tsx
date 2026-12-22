import { ArrowRight, CheckCircle2, AlertTriangle, AlertOctagon, Activity } from "lucide-react";
import type { ShiftNarrative } from "../../utils/shiftNarrative";

interface ShiftPulseBannerProps {
  narrative: ShiftNarrative;
  onAction?: (path: string) => void;
}

function getServicePeriodLabel(): string {
  const hour = new Date().getHours();
  if (hour >= 6 && hour < 12) return "Turno mañana · Desayunos y recepción";
  if (hour >= 12 && hour < 16) return "Servicio de mediodía y almuerzo";
  if (hour >= 16 && hour < 20) return "Turno tarde · Check-ins y aperitivo";
  return "Servicio nocturno · Salón y barra";
}

const TONE_MAP = {
  calm: {
    container: "border-[var(--dash-border)] bg-[var(--dash-surface)]",
    iconWrap: "text-[var(--dash-success)]",
    Icon: CheckCircle2,
  },
  busy: {
    container: "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)]",
    iconWrap: "text-[var(--dash-accent)]",
    Icon: Activity,
  },
  attention: {
    container: "border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)]",
    iconWrap: "text-[var(--dash-warning)]",
    Icon: AlertTriangle,
  },
  critical: {
    container: "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)]",
    iconWrap: "text-[var(--dash-danger)]",
    Icon: AlertOctagon,
  },
};

export default function ShiftPulseBanner({ narrative, onAction }: ShiftPulseBannerProps) {
  const style = TONE_MAP[narrative.tone];
  const { Icon } = style;
  const shiftLabel = getServicePeriodLabel();

  return (
    <section
      aria-label="Resumen del turno"
      className={`rounded-[12px] border px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${style.container}`}
      style={{ boxShadow: "var(--dash-shadow-card)" }}
    >
      <div className="flex items-start gap-3.5 min-w-0">
        <Icon size={20} className={`mt-1 flex-shrink-0 ${style.iconWrap}`} aria-hidden="true" />
        <div className="min-w-0">
          <h2 className="text-xl sm:text-[22px] font-bold tracking-[-0.02em] leading-snug text-[var(--dash-text)]">
            {narrative.headline}
          </h2>
          <p className="text-sm text-[var(--dash-text-secondary)] mt-0.5 leading-relaxed">
            <span className="font-semibold text-[var(--dash-text-muted)]">{shiftLabel}:</span>{" "}
            {narrative.detail}
          </p>
        </div>
      </div>

      {narrative.actionLabel && narrative.actionPath && onAction && (
        <button
          type="button"
          onClick={() => onAction(narrative.actionPath!)}
          className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg bg-[var(--dash-accent)] text-[var(--dash-on-accent)] text-sm font-semibold hover:bg-[var(--dash-accent-hover)] transition-colors flex-shrink-0"
        >
          <span>{narrative.actionLabel}</span>
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      )}
    </section>
  );
}
