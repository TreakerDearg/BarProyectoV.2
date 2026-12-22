import { ArrowRight, CheckCircle2, AlertTriangle, AlertOctagon, Activity } from "lucide-react";
import type { ShiftNarrative } from "../../utils/shiftNarrative";

interface ShiftPulseBannerProps {
  narrative: ShiftNarrative;
  onAction?: (path: string) => void;
}

const TONE_MAP = {
  calm: {
    container: "border-[#2E2A26] bg-[#191715]",
    iconWrap: "text-[#4A9D6B]",
    Icon: CheckCircle2,
  },
  busy: {
    container: "border-[#D98A2B]/35 bg-[#D98A2B]/8",
    iconWrap: "text-[#E59D42]",
    Icon: Activity,
  },
  attention: {
    container: "border-[#D98A2B]/45 bg-[#D98A2B]/10",
    iconWrap: "text-[#E59D42]",
    Icon: AlertTriangle,
  },
  critical: {
    container: "border-[#D9534F]/45 bg-[#D9534F]/10",
    iconWrap: "text-[#EA7A77]",
    Icon: AlertOctagon,
  },
};

export default function ShiftPulseBanner({ narrative, onAction }: ShiftPulseBannerProps) {
  const style = TONE_MAP[narrative.tone];
  const { Icon } = style;

  return (
    <section
      aria-label="Resumen del turno"
      className={`rounded-[12px] border px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${style.container}`}
    >
      <div className="flex items-start gap-3 min-w-0">
        <Icon size={20} className={`mt-0.5 flex-shrink-0 ${style.iconWrap}`} aria-hidden="true" />
        <div className="min-w-0">
          <h2 className="text-[15px] font-bold text-[#F4EFEA] leading-snug">
            {narrative.headline}
          </h2>
          <p className="text-sm text-[#B8B0A6] mt-0.5 leading-relaxed">
            {narrative.detail}
          </p>
        </div>
      </div>

      {narrative.actionLabel && narrative.actionPath && onAction && (
        <button
          type="button"
          onClick={() => onAction(narrative.actionPath!)}
          className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg bg-[#D98A2B] text-[#121110] text-sm font-bold hover:bg-[#E59D42] transition-colors flex-shrink-0"
        >
          <span>{narrative.actionLabel}</span>
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      )}
    </section>
  );
}
