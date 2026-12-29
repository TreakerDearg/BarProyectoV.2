import { useEffect, useState } from "react";
import { BookOpen, ChevronLeft, ChevronRight, Layers, ShieldCheck, SlidersHorizontal, Tv, X } from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

const STEPS = [
  {
    title: "Escenario de sorteo",
    icon: Tv,
    summary: "Gira la ruleta en vivo desde el botón central o desde el panel lateral. Cada sector ocupa exactamente su probabilidad real.",
    points: [
      "El resultado muestra precio, margen estimado y receta vinculada.",
      "Puedes imprimir la comanda del trago ganador directamente.",
      "Los avisos de premio legendario se sincronizan en tiempo real.",
    ],
  },
  {
    title: "Calibración de probabilidades",
    icon: SlidersHorizontal,
    summary: "El peso base se guarda sin alteraciones. La probabilidad efectiva multiplica ese peso por el modificador de rareza y el stock disponible.",
    points: [
      "Usa Presets para aplicar Happy Hour, Empujar stock o Mayor margen en un clic.",
      "Todas las acciones masivas usan una sola actualización por lote.",
      "El Simulador Monte Carlo permite validar desviaciones antes de abrir el turno.",
    ],
  },
  {
    title: "Gestión del Pool",
    icon: Layers,
    summary: "Agrega productos desde el catálogo sin abrir ventanas emergentes y edita categoría, rareza o peso en la misma tabla.",
    points: [
      "El sistema evita duplicados por producto vinculado o nombre.",
      "El último trago activo queda protegido para no dejar la ruleta vacía.",
    ],
  },
  {
    title: "Pity Vault, reglas y tickets VIP",
    icon: ShieldCheck,
    summary: "Revisa las rachas reales del equipo, ajusta los umbrales de garantía en MongoDB y valida tickets firmados de la app móvil.",
    points: [
      "Los empleados sin evaluaciones aparecen como Sin evaluar en lugar de valores fijos.",
      "El historial registra giros, cambios de reglas, altas, bajas y canjes de tickets.",
    ],
  },
];

export default function RouletteTutorial({ isOpen, onClose }: Props) {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const step = STEPS[stepIdx];
  const Icon = step.icon;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="roulette-guide-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border-strong)] shadow-[var(--dash-shadow-popover)] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--dash-border)]">
          <div className="flex items-center gap-2.5">
            <BookOpen size={18} className="text-[var(--dash-gold)]" aria-hidden="true" />
            <div>
              <h2 id="roulette-guide-title" className="text-sm font-bold text-[var(--dash-text)]">
                Guía de la ruleta
              </h2>
              <p className="text-[11px] text-[var(--dash-text-muted)] tabular-nums">
                Paso {stepIdx + 1} de {STEPS.length}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar guía"
            className="w-8 h-8 inline-flex items-center justify-center rounded-[6px] border border-[var(--dash-border)] bg-[var(--dash-surface-elevated)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>

        <div className="h-1 bg-[var(--dash-surface-subtle)]">
          <div
            className="h-full bg-[var(--dash-gold)] transition-all duration-200"
            style={{ width: `${((stepIdx + 1) / STEPS.length) * 100}%` }}
          />
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-[var(--dash-radius-control)] bg-[var(--dash-gold-tint)] border border-[var(--dash-gold-border)] text-[var(--dash-gold-text)] flex items-center justify-center shrink-0">
              <Icon size={18} aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--dash-text)]">{step.title}</h3>
              <p className="text-xs text-[var(--dash-text-secondary)] mt-1 leading-relaxed">
                {step.summary}
              </p>
            </div>
          </div>

          <ul className="space-y-2 rounded-[var(--dash-radius-control)] bg-[var(--dash-surface-subtle)] border border-[var(--dash-border)] p-3.5">
            {step.points.map((pt, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-[var(--dash-text-secondary)]">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--dash-gold)] mt-1.5 shrink-0" aria-hidden="true" />
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center justify-between px-5 py-3.5 border-t border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]">
          <button
            type="button"
            disabled={stepIdx === 0}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] text-xs font-medium text-[var(--dash-text)] disabled:opacity-40"
          >
            <ChevronLeft size={14} aria-hidden="true" />
            <span>Anterior</span>
          </button>

          {stepIdx < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.min(STEPS.length - 1, i + 1))}
              className="inline-flex items-center gap-1 px-4 py-1.5 rounded-[var(--dash-radius-control)] bg-[var(--dash-gold)] text-[#09090B] text-xs font-semibold hover:brightness-105"
            >
              <span>Siguiente</span>
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center px-4 py-1.5 rounded-[var(--dash-radius-control)] bg-[var(--dash-gold)] text-[#09090B] text-xs font-semibold hover:brightness-105"
            >
              Entendido
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
