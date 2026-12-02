"use client";

import { motion, useMotionValue, animate } from "framer-motion";
import { memo, useEffect, useRef, useState } from "react";
import type { RouletteDrinkRow } from "@/lib/types/api";
import type { RoulettePhase } from "@/hooks/useRoulette";
import styles from "./RouletteWheel.module.css";

const SVG_SIZE = 400;
const CX = SVG_SIZE / 2;
const CY = SVG_SIZE / 2;
const RADIUS = 172;
const HUB_R = 38;

function arcPath(cx: number, cy: number, r: number, startDeg: number, sweepDeg: number): string {
  const s = (startDeg * Math.PI) / 180;
  const e = ((startDeg + sweepDeg) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(s);
  const y1 = cy + r * Math.sin(s);
  const x2 = cx + r * Math.cos(e);
  const y2 = cy + r * Math.sin(e);
  const largeArc = sweepDeg > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
}

function getSegmentFill(rarity: string | undefined, index: number): string {
  const r = (rarity ?? "COMMON").toUpperCase();
  if (r === "LEGENDARY") return "url(#web_grad_LEGENDARY)";
  if (r === "EPIC") return index % 2 === 0 ? "url(#web_grad_EPIC_A)" : "url(#web_grad_EPIC_B)";
  if (r === "RARE") return index % 2 === 0 ? "url(#web_grad_RARE_A)" : "url(#web_grad_RARE_B)";
  return index % 2 === 0 ? "url(#web_grad_COMMON_A)" : "url(#web_grad_COMMON_B)";
}

function formatWheelLabel(name: string): { line1: string; line2?: string } {
  const clean = name.trim();
  const words = clean.split(/\s+/);
  if (words.length === 1 || clean.length <= 12) {
    return { line1: clean.slice(0, 14) };
  }
  const mid = Math.ceil(words.length / 2);
  return {
    line1: words.slice(0, mid).join(" ").slice(0, 14),
    line2: words.slice(mid).join(" ").slice(0, 14),
  };
}

interface RouletteWheelProps {
  drinks: RouletteDrinkRow[];
  phase: RoulettePhase;
  targetAngle: number | null;
  onAnimationComplete: () => void;
}

export const RouletteWheel = memo(function RouletteWheel({
  drinks,
  phase,
  targetAngle,
  onAnimationComplete,
}: RouletteWheelProps) {
  const rotationValue = useMotionValue(0);
  const currentAngleRef = useRef(0);
  const animationRef = useRef<ReturnType<typeof animate> | null>(null);
  const [prefersReduced, setPrefersReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReduced(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    if (phase === "spinning") {
      const spins = prefersReduced ? 1 : 3;
      const freeSpinTarget = currentAngleRef.current + spins * 360;

      animationRef.current?.stop();
      animationRef.current = animate(rotationValue, freeSpinTarget, {
        duration: prefersReduced ? 0.8 : 2.1,
        ease: "linear",
        repeat: Infinity,
        onUpdate: (v) => {
          currentAngleRef.current = v;
        },
      });
    } else if (phase === "revealing" && targetAngle !== null) {
      animationRef.current?.stop();

      const startAngle = currentAngleRef.current;
      const desiredMod = ((targetAngle % 360) + 360) % 360;
      const currentMod = ((startAngle % 360) + 360) % 360;
      const deltaMod = (desiredMod - currentMod + 360) % 360;
      const laps = prefersReduced ? 1 : 5;
      const finalTarget = startAngle + laps * 360 + deltaMod;

      animationRef.current = animate(rotationValue, finalTarget, {
        duration: prefersReduced ? 0.9 : 3.8,
        ease: [0.16, 1, 0.3, 1],
        onUpdate: (v) => {
          currentAngleRef.current = v;
        },
        onComplete: () => {
          currentAngleRef.current = finalTarget;
          onAnimationComplete();
        },
      });
    }
  }, [phase, targetAngle, prefersReduced, onAnimationComplete, rotationValue]);

  useEffect(() => {
    return () => {
      animationRef.current?.stop();
    };
  }, []);

  const count = drinks.length || 1;
  const sweep = 360 / count;
  const isSpinning = phase === "spinning" || phase === "revealing";

  return (
    <div className={styles.wheelStage}>
      {/* Halo radial detrás de la rueda */}
      <div
        className={`${styles.ambientGlow} ${isSpinning ? styles.ambientGlowActive : ""}`}
        aria-hidden="true"
      />

      <div className={styles.wheelFrame}>
        {/* Puntero superior metálico con rebote */}
        <motion.div
          className={styles.pointerWrap}
          animate={
            phase === "result"
              ? { y: [0, -8, 0] }
              : isSpinning
              ? { rotate: [0, -4, 3, -2, 0] }
              : { y: 0, rotate: 0 }
          }
          transition={
            isSpinning
              ? { duration: 0.25, repeat: Infinity }
              : { duration: 0.4 }
          }
          aria-hidden="true"
        >
          <svg width="32" height="36" viewBox="0 0 32 36">
            <polygon points="4,2 28,2 16,32" fill="#090C10" opacity="0.65" />
            <polygon points="6,2 26,2 16,28" fill="#F0B429" stroke="#FFF3D1" strokeWidth="1.5" />
            <circle cx="16" cy="8" r="3" fill="#090C10" />
          </svg>
        </motion.div>

        {/* Rueda SVG rotante */}
        <motion.div
          className={styles.wheelRotator}
          style={{ rotate: rotationValue }}
        >
          <svg
            viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
            className={styles.wheelSvg}
            role="img"
            aria-label="Ruleta de tragos Nebula"
          >
            <defs>
              <linearGradient id="web_grad_COMMON_A" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#1D2432" />
                <stop offset="100%" stopColor="#11151E" />
              </linearGradient>
              <linearGradient id="web_grad_COMMON_B" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#262F40" />
                <stop offset="100%" stopColor="#161C28" />
              </linearGradient>
              <linearGradient id="web_grad_RARE_A" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#1B4D7A" />
                <stop offset="100%" stopColor="#0D2842" />
              </linearGradient>
              <linearGradient id="web_grad_RARE_B" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#236096" />
                <stop offset="100%" stopColor="#113354" />
              </linearGradient>
              <linearGradient id="web_grad_EPIC_A" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#7C223B" />
                <stop offset="100%" stopColor="#420E1E" />
              </linearGradient>
              <linearGradient id="web_grad_EPIC_B" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#942A48" />
                <stop offset="100%" stopColor="#521225" />
              </linearGradient>
              <linearGradient id="web_grad_LEGENDARY" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#F7C948" />
                <stop offset="55%" stopColor="#D99B1C" />
                <stop offset="100%" stopColor="#9A6608" />
              </linearGradient>
            </defs>

            {drinks.map((drink, idx) => {
              const start = -90 + idx * sweep;
              const midDeg = start + sweep / 2;
              const rad = (midDeg * Math.PI) / 180;
              const tx = CX + RADIUS * 0.62 * Math.cos(rad);
              const ty = CY + RADIUS * 0.62 * Math.sin(rad);

              const norm = ((midDeg % 360) + 360) % 360;
              const textRot = norm > 90 && norm < 270 ? midDeg - 90 : midDeg + 90;
              const { line1, line2 } = formatWheelLabel(drink.name);
              const isLegendary = drink.rarity === "LEGENDARY";

              return (
                <g key={drink._id ?? idx}>
                  <path
                    d={arcPath(CX, CY, RADIUS, start, sweep)}
                    fill={getSegmentFill(drink.rarity, idx)}
                    stroke="rgba(240, 180, 41, 0.35)"
                    strokeWidth={1.6}
                  />
                  {sweep > 16 && (
                    <text
                      x={tx}
                      y={ty}
                      fill={isLegendary ? "#090C10" : "#F8FAFC"}
                      fontSize={count > 8 ? 10 : 12}
                      fontWeight="700"
                      textAnchor="middle"
                      transform={`rotate(${textRot}, ${tx}, ${ty})`}
                      style={{ textTransform: "uppercase", letterSpacing: "0.03em" }}
                    >
                      {line2 ? (
                        <>
                          <tspan x={tx} dy="-5">{line1}</tspan>
                          <tspan x={tx} dy="13" opacity="0.9">{line2}</tspan>
                        </>
                      ) : (
                        <tspan x={tx} dy="4">{line1}</tspan>
                      )}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Hub central */}
            <circle cx={CX} cy={CY} r={HUB_R + 6} fill="#090C10" stroke="#F0B429" strokeWidth="2.5" />
            <circle cx={CX} cy={CY} r={HUB_R} fill="#131922" />
            <text
              x={CX}
              y={CY + 7}
              textAnchor="middle"
              fill="#F0B429"
              fontSize="20"
              fontWeight="900"
              letterSpacing="0.06em"
            >
              N
            </text>
          </svg>
        </motion.div>

        {/* Aro exterior estático con 24 luces perimetrales */}
        <svg
          viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
          className={styles.overlayRingSvg}
          aria-hidden="true"
        >
          <circle
            cx={CX}
            cy={CY}
            r={RADIUS + 8}
            fill="none"
            stroke="rgba(240, 180, 41, 0.55)"
            strokeWidth="2"
          />
          <circle
            cx={CX}
            cy={CY}
            r={RADIUS + 16}
            fill="none"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth="1"
          />
          {Array.from({ length: 24 }).map((_, i) => {
            const angle = ((i * 15 - 90) * Math.PI) / 180;
            const lx = CX + (RADIUS + 12) * Math.cos(angle);
            const ly = CY + (RADIUS + 12) * Math.sin(angle);
            const isAlt = i % 2 === 0;
            return (
              <circle
                key={i}
                cx={lx}
                cy={ly}
                r={isSpinning ? 3.8 : 3.2}
                fill={isAlt ? "#F0B429" : "#F8FAFC"}
                opacity={isSpinning ? (isAlt ? 1 : 0.65) : isAlt ? 0.9 : 0.35}
              />
            );
          })}
        </svg>
      </div>
    </div>
  );
});
