// ─────────────────────────────────────────────────────────────────────────────
// NEBULA — rouletteAngle
// Calcula el ángulo de destino para que la rueda decelere exactamente
// con el segmento ganador bajo el pointer (posición 270° = top).
//
// Replica la lógica de calculateTargetAngle del desktop (ADR-005),
// adaptada para mobile (6–8 vueltas en lugar de 8–12).
// ─────────────────────────────────────────────────────────────────────────────

import type { RouletteDrinkDTO } from '../types/api';

/**
 * Dado el array de tragos (con probabilidades), el ID del ganador y el
 * ángulo actual de la rueda (en grados absolutos), retorna el ángulo
 * destino que lleva el centro del segmento ganador al pointer (top).
 *
 * @param drinks     - Array de tragos con `probability` calculado por el backend
 * @param winnerId   - `_id` del trago ganador
 * @param currentDeg - Ángulo actual de `spinDeg` (grados absolutos, puede superar 360)
 * @returns          - Ángulo destino absoluto (siempre > currentDeg)
 */
export function calculateTargetAngle(
  drinks:     RouletteDrinkDTO[],
  winnerId:   string,
  currentDeg: number,
): number {
  const count = drinks.length;
  if (count === 0) return currentDeg + 6 * 360;

  const idx = drinks.findIndex((d) => d._id === winnerId);
  const winnerIndex = idx >= 0 ? idx : 0;

  const sweep = 360 / count;
  // En MobileWheel el segmento 0 empieza en -90° (debajo del pointer superior).
  // El centro del segmento ganador está desplazado `(winnerIndex + 0.5) * sweep` grados.
  const centerOffset = (winnerIndex + 0.5) * sweep;

  // Ángulo módulo 360 necesario para alinear el centro del ganador con el pointer (-90° / 270°)
  const desiredMod = (360 - (centerOffset % 360)) % 360;
  const currentMod = ((currentDeg % 360) + 360) % 360;
  const deltaMod   = (desiredMod - currentMod + 360) % 360;

  // 6–8 vueltas completas desde el ángulo actual + delta exacto
  const laps = 6 + Math.floor(Math.random() * 3);
  return currentDeg + laps * 360 + deltaMod;
}
