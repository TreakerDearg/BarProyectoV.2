import { useMemo } from "react";
import type { RouletteDrink, RouletteSpinResult, RouletteTab, SpinPhase } from "../../types/roulette";
import type { ContiguousSlice } from "../../utils/rouletteMath";
import { CATEGORY_LABELS, RARITY_META, RARITY_ORDER } from "../../utils/rouletteMath";
import RoulettePreview from "../RoulettePreview/RoulettePreview";
import WinnerCard from "../WinnerCard";
import RarityBadge from "../RarityBadge";

interface RouletteStageViewProps {
  drinks: RouletteDrink[];
  slices: ContiguousSlice[];
  phase: SpinPhase;
  targetAngle: number | null;
  revealedResult: RouletteSpinResult | null;
  onWheelLanded: () => void;
  onSpin: () => void;
  onNavigateTab: (tab: RouletteTab) => void;
}

export default function RouletteStageView({
  drinks,
  slices,
  phase,
  targetAngle,
  revealedResult,
  onWheelLanded,
  onSpin,
  onNavigateTab,
}: RouletteStageViewProps) {
  const activeDrinks = useMemo(
    () =>
      drinks
        .filter((d) => d && d.active)
        .sort((a, b) => (b.probability ?? 0) - (a.probability ?? 0)),
    [drinks]
  );

  const raritySummary = useMemo(
    () =>
      RARITY_ORDER.map((rarity) => {
        const group = activeDrinks.filter((d) => d.rarity === rarity);
        const prob = group.reduce((sum, d) => sum + (d.probability ?? 0), 0);
        return { rarity, count: group.length, probability: prob };
      }),
    [activeDrinks]
  );

  const statusLabel =
    phase === "idle"
      ? "En espera"
      : phase === "launching"
      ? "Iniciando giro"
      : phase === "spinning"
      ? "Seleccionando trago"
      : phase === "revealing"
      ? "Frenando rueda"
      : phase === "landing"
      ? "Resultado listo"
      : "Premio revelado";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* Main wheel stage */}
      <section className="lg:col-span-7 rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-[var(--dash-shadow-card)]">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--dash-border)] pb-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--dash-text)]">Escenario de sorteo</h2>
            <p className="text-xs text-[var(--dash-text-muted)]">
              Sectores proporcionales a la probabilidad real del pool activo
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[var(--dash-surface-elevated)] border border-[var(--dash-border)] text-[var(--dash-text-secondary)]">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                phase === "spinning" || phase === "revealing"
                  ? "bg-[var(--dash-gold)] animate-pulse"
                  : "bg-[var(--dash-success)]"
              }`}
              aria-hidden="true"
            />
            {statusLabel}
          </span>
        </div>

        <div className="py-2 flex items-center justify-center">
          <RoulettePreview
            slices={slices}
            phase={phase}
            targetAngle={targetAngle}
            onWheelLanded={onWheelLanded}
            revealedResult={revealedResult?.result ?? null}
            onSpinClick={onSpin}
          />
        </div>

        {/* Rarity legend strip (compact, honest, zero empty oversized boxes) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-[var(--dash-border)]">
          {raritySummary.map(({ rarity, count, probability }) => {
            const meta = RARITY_META[rarity];
            return (
              <div
                key={rarity}
                className="rounded-[var(--dash-radius-control)] bg-[var(--dash-surface-subtle)] border border-[var(--dash-border)] px-3 py-2 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: meta.hex }}
                      aria-hidden="true"
                    />
                    <span className="text-[11px] font-semibold text-[var(--dash-text)] truncate">
                      {meta.label}
                    </span>
                  </div>
                  <span className="text-[11px] text-[var(--dash-text-muted)] tabular-nums">
                    {count} {count === 1 ? "trago" : "tragos"}
                  </span>
                </div>
                <span className="text-xs font-bold tabular-nums text-[var(--dash-text-secondary)]">
                  {probability.toFixed(1)}%
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Right column: winner podium + active pool */}
      <div className="lg:col-span-5 flex flex-col gap-4">
        <WinnerCard
          result={revealedResult}
          phase={phase}
          onSpin={onSpin}
          hasActiveDrinks={activeDrinks.length > 0}
        />

        <section className="rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] p-4 shadow-[var(--dash-shadow-card)]">
          <div className="flex items-center justify-between border-b border-[var(--dash-border)] pb-2.5 mb-2.5">
            <h3 className="text-sm font-semibold text-[var(--dash-text)]">
              Pool en rotación
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab("calibrate")}
              className="text-xs font-medium text-[var(--dash-gold-text)] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dash-gold)] rounded"
            >
              Ajustar pesos
            </button>
          </div>

          {activeDrinks.length === 0 ? (
            <p className="text-xs text-[var(--dash-text-muted)] py-4 text-center">
              No hay tragos activos. Agrega tragos desde la pestaña Pool.
            </p>
          ) : (
            <ul className="space-y-1.5 max-h-[240px] overflow-y-auto dash-scrollbar pr-1">
              {activeDrinks.map((drink) => (
                <li
                  key={drink._id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-[var(--dash-radius-control)] bg-[var(--dash-surface-subtle)] border border-[var(--dash-border)]"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--dash-text)] capitalize truncate">
                      {drink.name}
                    </p>
                    <p className="text-[11px] text-[var(--dash-text-muted)]">
                      {CATEGORY_LABELS[drink.category] ?? drink.category}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <RarityBadge rarity={drink.rarity} size="sm" />
                    <span className="text-xs font-bold text-[var(--dash-gold-text)] tabular-nums w-11 text-right">
                      {(drink.probability ?? 0).toFixed(1)}%
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
