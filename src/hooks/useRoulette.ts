"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import {
  getPublicRouletteDrinks,
  spinRoulette,
} from "@/lib/api/bartender";
import { useClienteStore } from "@/stores/useClienteStore";
import type { RouletteDrinkRow } from "@/lib/types/api";

// ─────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────

export type RoulettePhase =
  | "loading"   // cargando tragos desde la API
  | "idle"      // lista, esperando interacción
  | "spinning"  // rueda girando + esperando resultado del backend
  | "revealing" // resultado recibido, animación terminando en el segmento
  | "result"    // resultado completo, mostrando modal
  | "error"     // error de red o de lógica
  | "empty";    // no hay tragos configurados

export interface SpinResult {
  drink: RouletteDrinkRow;
  targetAngle: number; // ángulo en grados al que debe parar la rueda
}

export interface RouletteHistoryItem {
  id: string;
  name: string;
  rarity: string;
  timestamp: number;
}

export interface RouletteState {
  phase: RoulettePhase;
  drinks: RouletteDrinkRow[];
  result: SpinResult | null;
  history: RouletteHistoryItem[];
  error: string | null;
  isAddingToCart: boolean;
}

// ─────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────

/**
 * Calcula el ángulo módulo 360 (0-359) necesario para que el centro
 * del segmento ganador (en rueda SVG uniforme empezando en -90°)
 * quede exactamente bajo el puntero superior.
 */
export function calculateTargetAngle(
  drinks: RouletteDrinkRow[],
  winnerDrink: RouletteDrinkRow
): number {
  const count = drinks.length;
  if (count === 0) return 6 * 360;

  const idx = drinks.findIndex((d) => d._id === winnerDrink._id);
  const winnerIndex = idx >= 0 ? idx : 0;
  const sweep = 360 / count;
  const centerOffset = (winnerIndex + 0.5) * sweep;

  const desiredMod = (360 - (centerOffset % 360)) % 360;
  const fullRotations = 5 + Math.floor(Math.random() * 3); // 5-7 vueltas
  return fullRotations * 360 + desiredMod;
}

// ─────────────────────────────────────────────────────────────────
// Hook principal
// ─────────────────────────────────────────────────────────────────

export function useRoulette() {
  const [state, setState] = useState<RouletteState>({
    phase: "loading",
    drinks: [],
    result: null,
    history: [],
    error: null,
    isAddingToCart: false,
  });

  // Ref para evitar re-render loops al usar setState dentro de callbacks
  const drinksRef = useRef<RouletteDrinkRow[]>([]);

  // ── Carga inicial de tragos ─────────────────────────────────────
  useEffect(() => {
    let alive = true;

    setState((s) => ({ ...s, phase: "loading" }));

    getPublicRouletteDrinks()
      .then((data) => {
        if (!alive) return;
        drinksRef.current = data;
        setState((s) => ({
          ...s,
          drinks: data,
          phase: data.length === 0 ? "empty" : "idle",
          error: null,
        }));
      })
      .catch((e: Error) => {
        if (!alive) return;
        setState((s) => ({
          ...s,
          phase: "error",
          error: e.message || "No se pudo cargar la ruleta",
        }));
      });

    return () => {
      alive = false;
    };
  }, []);

  // ── Iniciar giro ────────────────────────────────────────────────
  const spin = useCallback(async () => {
    const currentDrinks = drinksRef.current;
    if (!currentDrinks.length) return;

    // Pasar a fase spinning inmediatamente (la rueda empieza a girar)
    setState((s) => ({
      ...s,
      phase: "spinning",
      result: null,
      error: null,
    }));

    try {
      // Llamar al backend mientras la rueda gira visualmente
      const { result: winnerDrink } = await spinRoulette();

      const targetAngle = calculateTargetAngle(
        currentDrinks,
        winnerDrink as RouletteDrinkRow
      );

      // Pasar a "revealing": la rueda ahora termina en el ángulo exacto
      setState((s) => ({
        ...s,
        phase: "revealing",
        result: {
          drink: winnerDrink as RouletteDrinkRow,
          targetAngle,
        },
      }));
    } catch (e) {
      setState((s) => ({
        ...s,
        phase: "error",
        error:
          e instanceof Error
            ? e.message
            : "No pudimos preparar la ruleta. Intentá nuevamente.",
      }));
    }
  }, []);

  // ── Cuando la animación termina → breve pausa celebrando y abrir modal ──
  const onAnimationComplete = useCallback(() => {
    setTimeout(() => {
      setState((s) => {
        if (s.phase !== "revealing") return s;
        const nextHistory = s.result?.drink
          ? [
              {
                id: `${s.result.drink._id}-${Date.now()}`,
                name: s.result.drink.name,
                rarity: s.result.drink.rarity ?? "COMMON",
                timestamp: Date.now(),
              },
              ...s.history,
            ].slice(0, 6)
          : s.history;
        return { ...s, phase: "result", history: nextHistory };
      });
    }, 650);
  }, []);

  // ── Agregar al carrito ──────────────────────────────────────────
  const addToCart = useCallback(async () => {
    setState((s) => ({ ...s, isAddingToCart: true }));

    try {
      const { useClienteStore: getStore } = await import(
        "@/stores/useClienteStore"
      );
      const store = getStore.getState();
      const drink = state.result?.drink;

      if (drink) {
        const prod = drink.product;
        const price = prod ? (prod.dynamicPrice ?? prod.price ?? 0) : 0;
        store.addToCart({
          productId: prod?._id ?? drink._id,
          name: prod?.name ?? drink.name,
          quantity: 1,
          notes: `Ruleta Nebula (${drink.rarity ?? "COMMON"})`,
          price,
        });
      }

      setState((s) => ({ ...s, phase: "idle", result: null, isAddingToCart: false }));
    } catch {
      setState((s) => ({
        ...s,
        isAddingToCart: false,
        error: "No se pudo agregar al carrito",
      }));
    }
  }, [state.result]);

  // ── Volver a girar ──────────────────────────────────────────────
  const spinAgain = useCallback(() => {
    setState((s) => ({ ...s, phase: "idle", result: null, error: null }));
  }, []);

  // ── Reintentar carga ────────────────────────────────────────────
  const retry = useCallback(() => {
    let alive = true;

    setState((s) => ({ ...s, phase: "loading", error: null }));

    getPublicRouletteDrinks()
      .then((data) => {
        if (!alive) return;
        drinksRef.current = data;
        setState((s) => ({
          ...s,
          drinks: data,
          phase: data.length === 0 ? "empty" : "idle",
          error: null,
        }));
      })
      .catch((e: Error) => {
        if (!alive) return;
        setState((s) => ({
          ...s,
          phase: "error",
          error: e.message || "No se pudo cargar la ruleta",
        }));
      });

    return () => {
      alive = false;
    };
  }, []);

  // ── Cerrar modal sin acción ──────────────────────────────────────
  const dismissResult = useCallback(() => {
    setState((s) => ({ ...s, phase: "idle", result: null }));
  }, []);

  return {
    ...state,
    spin,
    onAnimationComplete,
    addToCart,
    spinAgain,
    retry,
    dismissResult,
  };
}
