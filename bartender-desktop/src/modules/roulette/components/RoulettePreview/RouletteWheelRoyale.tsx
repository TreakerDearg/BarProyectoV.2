import { useEffect, useMemo, useRef, useState } from "react";
import type { SpinPhase } from "../../types/roulette";
import type { ContiguousSlice } from "../../utils/rouletteMath";
import RouletteSliceRoyale from "./RouletteSliceRoyale";
import RoulettePointer from "./RoulettePointer";

interface Props {
  slices: ContiguousSlice[];
  phase: SpinPhase;
  targetAngle: number | null;
  onLanded: () => void;
  revealedDrinkId?: string | null;
  onSpinClick?: () => void;
}

export default function RouletteWheelRoyale({
  slices,
  phase,
  targetAngle,
  onLanded,
  revealedDrinkId,
  onSpinClick,
}: Props) {
  const [rotation, setRotation] = useState(0);

  const freeSpinRafRef = useRef<number | null>(null);
  const freeSpinAngleRef = useRef(0);
  const lastFrameRef = useRef<number>(0);

  const onLandedRef = useRef(onLanded);
  useEffect(() => {
    onLandedRef.current = onLanded;
  }, [onLanded]);

  const isSpinning = phase === "spinning" || phase === "revealing" || phase === "launching";
  const canSpin = (phase === "idle" || phase === "revealed") && slices.length > 0;
  const needleBounce = phase === "landing";
  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const transitionStyle =
    phase === "revealing" && targetAngle !== null && !prefersReduced
      ? "transform 4.4s cubic-bezier(0.12, 0.85, 0.24, 1)"
      : "none";

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (phase === "spinning") {
      if (reduced) return;

      const loop = (ts: number) => {
        if (lastFrameRef.current === 0) lastFrameRef.current = ts;
        const delta = ts - lastFrameRef.current;
        lastFrameRef.current = ts;
        freeSpinAngleRef.current += (delta / 1000) * 240;
        setRotation(freeSpinAngleRef.current);
        freeSpinRafRef.current = requestAnimationFrame(loop);
      };

      freeSpinRafRef.current = requestAnimationFrame(loop);
      return () => {
        if (freeSpinRafRef.current !== null) cancelAnimationFrame(freeSpinRafRef.current);
        freeSpinRafRef.current = null;
        lastFrameRef.current = 0;
      };
    }

    if (phase === "revealing" && targetAngle !== null) {
      if (freeSpinRafRef.current !== null) cancelAnimationFrame(freeSpinRafRef.current);
      freeSpinRafRef.current = null;
      lastFrameRef.current = 0;

      const baseCycles = Math.ceil(freeSpinAngleRef.current / 360) + (reduced ? 0 : 1);
      const finalAngle = baseCycles * 360 + targetAngle;
      freeSpinAngleRef.current = finalAngle;

      if (reduced) {
        const raf = requestAnimationFrame(() => setRotation(finalAngle));
        const timer = setTimeout(() => onLandedRef.current(), 120);
        return () => {
          cancelAnimationFrame(raf);
          clearTimeout(timer);
        };
      }

      const raf = requestAnimationFrame(() => setRotation(finalAngle));
      const timer = setTimeout(() => onLandedRef.current(), 4500);
      return () => {
        cancelAnimationFrame(raf);
        clearTimeout(timer);
      };
    }

    if (phase === "idle" || phase === "revealed") {
      if (freeSpinRafRef.current !== null) cancelAnimationFrame(freeSpinRafRef.current);
      freeSpinRafRef.current = null;
      lastFrameRef.current = 0;
    }
  }, [phase, targetAngle]);

  const ticks = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => {
        const rad = ((i * 15 - 90) * Math.PI) / 180;
        return {
          cx: 100 + 97 * Math.cos(rad),
          cy: 100 + 97 * Math.sin(rad),
        };
      }),
    []
  );

  if (slices.length === 0) {
    return (
      <div className="w-72 h-72 sm:w-80 sm:h-80 rounded-full border-2 border-dashed border-[var(--dash-border-strong)] bg-[var(--dash-surface-subtle)] flex flex-col items-center justify-center text-center p-6">
        <p className="text-sm font-semibold text-[var(--dash-text)]">Sin tragos activos</p>
        <p className="text-xs text-[var(--dash-text-muted)] mt-1">
          Agrega o activa al menos un trago en la pestaña Pool.
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-72 h-72 sm:w-96 sm:h-96 lg:w-[420px] lg:h-[420px] flex items-center justify-center select-none">
      <RoulettePointer needleBounce={needleBounce} isActive={isSpinning} />

      <svg
        viewBox="0 0 200 200"
        role="img"
        aria-label={`Ruleta con ${slices.length} tragos activos`}
        className="w-full h-full drop-shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
        style={{
          transform: `rotate(${rotation}deg)`,
          transition: transitionStyle,
        }}
      >
        <circle cx="100" cy="100" r="99" fill="#09090B" />
        <circle
          cx="100"
          cy="100"
          r="98.2"
          fill="none"
          stroke="#F0B429"
          strokeWidth="1.6"
          opacity="0.85"
        />
        <circle cx="100" cy="100" r="94.5" fill="#121216" />

        {slices.map((slice, index) => (
          <RouletteSliceRoyale
            key={slice._id}
            index={index}
            startAngle={slice.startAngle}
            sliceAngle={slice.sliceAngle}
            label={slice.name}
            rarity={slice.rarity}
            isWinner={phase === "revealed" && revealedDrinkId === slice._id}
          />
        ))}

        {ticks.map((t, i) => (
          <circle
            key={i}
            cx={t.cx}
            cy={t.cy}
            r={isSpinning ? 1.15 : 0.9}
            fill={i % 2 === 0 ? "#FCD34D" : "#71717A"}
            opacity={isSpinning ? 0.95 : 0.65}
          />
        ))}
      </svg>

      {/* Center spin trigger (inspired by Obsidian Core concept) */}
      <button
        type="button"
        onClick={onSpinClick}
        disabled={!canSpin || !onSpinClick}
        aria-label={isSpinning ? "Ruleta girando" : "Girar ruleta"}
        className={`absolute w-20 h-20 sm:w-24 sm:h-24 rounded-full border-2 font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--dash-gold)]/50 ${
          canSpin && onSpinClick
            ? "bg-[var(--dash-gold)] text-[#09090B] border-[#FDE68A] hover:brightness-105 active:scale-95 shadow-[0_0_24px_rgba(240,180,41,0.35)]"
            : "bg-[var(--dash-surface-elevated)] text-[var(--dash-text-muted)] border-[var(--dash-border-strong)] cursor-not-allowed"
        }`}
      >
        {isSpinning ? "..." : "Girar"}
      </button>
    </div>
  );
}
