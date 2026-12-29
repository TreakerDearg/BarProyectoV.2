import {
  Tv,
  SlidersHorizontal,
  Layers,
  ShieldCheck,
  Volume2,
  VolumeX,
  HelpCircle,
  RefreshCw,
} from "lucide-react";
import type { RouletteTab } from "../types/roulette";

interface RouletteTopBarProps {
  activeTab: RouletteTab;
  onTabChange: (tab: RouletteTab) => void;
  activeCount: number;
  totalCount: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onOpenTutorial: () => void;
  onRefresh: () => void;
  loading: boolean;
}

const TABS: Array<{ id: RouletteTab; label: string; icon: typeof Tv }> = [
  { id: "stage", label: "Escenario", icon: Tv },
  { id: "calibrate", label: "Calibración", icon: SlidersHorizontal },
  { id: "pool", label: "Pool", icon: Layers },
  { id: "audit", label: "Pity y Auditoría", icon: ShieldCheck },
];

export default function RouletteTopBar({
  activeTab,
  onTabChange,
  activeCount,
  totalCount,
  isMuted,
  onToggleMute,
  onOpenTutorial,
  onRefresh,
  loading,
}: RouletteTopBarProps) {
  return (
    <header className="w-full rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] px-4 sm:px-5 py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 shadow-[var(--dash-shadow-card)]">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-lg sm:text-xl font-bold text-[var(--dash-text)] tracking-tight">
            Ruleta de tragos
          </h1>
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--dash-success-tint)] text-[var(--dash-success-text)] border border-[var(--dash-success-border)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--dash-success)]" aria-hidden="true" />
            En vivo
          </span>
        </div>
        <p className="text-xs text-[var(--dash-text-muted)] mt-0.5 tabular-nums">
          {activeCount} activos de {totalCount} en el pool
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <nav
          aria-label="Secciones de la ruleta"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-[var(--dash-radius-control)] bg-[var(--dash-surface-subtle)] border border-[var(--dash-border)]"
        >
          {TABS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTabChange(id)}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-xs font-medium transition-colors whitespace-nowrap min-h-[34px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dash-gold)] ${
                  isActive
                    ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                    : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
                }`}
              >
                <Icon size={14} aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? "Activar sonido de ruleta" : "Silenciar sonido de ruleta"}
            title={isMuted ? "Activar sonido" : "Silenciar"}
            className="inline-flex items-center justify-center w-9 h-9 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-elevated)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] hover:border-[var(--dash-border-strong)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dash-gold)]"
          >
            {isMuted ? (
              <VolumeX size={15} aria-hidden="true" />
            ) : (
              <Volume2 size={15} className="text-[var(--dash-gold)]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onRefresh}
            aria-label="Sincronizar ruleta"
            title="Sincronizar"
            className="inline-flex items-center justify-center w-9 h-9 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-elevated)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] hover:border-[var(--dash-border-strong)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dash-gold)]"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenTutorial}
            aria-label="Abrir guía de uso de la ruleta"
            title="Guía de uso"
            className="inline-flex items-center justify-center w-9 h-9 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-elevated)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] hover:border-[var(--dash-border-strong)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dash-gold)]"
          >
            <HelpCircle size={15} aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
