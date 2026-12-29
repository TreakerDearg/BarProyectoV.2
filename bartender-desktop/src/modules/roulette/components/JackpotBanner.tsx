import { useEffect } from "react";
import { Award, X } from "lucide-react";

interface JackpotBannerProps {
  visible: boolean;
  drinkName: string;
  onClose: () => void;
}

export default function JackpotBanner({ visible, drinkName, onClose }: JackpotBannerProps) {
  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(onClose, 8000);
    return () => clearTimeout(timer);
  }, [visible, onClose]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,560px)] rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-gold-border)] shadow-[var(--dash-shadow-popover)] px-4 py-3 flex items-center justify-between gap-3"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="w-9 h-9 rounded-full bg-[var(--dash-gold-tint)] border border-[var(--dash-gold-border)] text-[var(--dash-gold-text)] flex items-center justify-center shrink-0"
          aria-hidden="true"
        >
          <Award size={18} />
        </div>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--dash-gold-text)]">
            Premio legendario
          </p>
          <p className="text-sm font-bold text-[var(--dash-text)] capitalize truncate">
            {drinkName}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar aviso de premio legendario"
        className="w-8 h-8 inline-flex items-center justify-center rounded-[6px] border border-[var(--dash-border)] bg-[var(--dash-surface-elevated)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] shrink-0"
      >
        <X size={14} aria-hidden="true" />
      </button>
    </div>
  );
}
