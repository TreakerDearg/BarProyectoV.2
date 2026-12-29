"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { getPublicPromotions } from "@/lib/api/bartender";
import type { ProductPublicDTO, PromotionPublicDTO } from "@/lib/types/api";
import { initSocket, onPricingChange } from "@/lib/realtime/socket";

export interface ProductPromotion {
  promoId: string;
  promoName: string;
  type: string;
  value: number;
  promoPrice: number | null;
  label: string;
}

export interface UsePromotionsState {
  promotions: PromotionPublicDTO[];
  loading: boolean;
  error: string | null;
  hasError: boolean;
}

export interface UsePromotionsActions {
  getProductPromotion: (
    productOrId: string | ProductPublicDTO,
    basePrice: number
  ) => ProductPromotion | null;
  retry: () => void;
}

const DAY_ALIASES: Record<number, string[]> = {
  0: ["0", "sun", "sunday", "dom", "domingo"],
  1: ["1", "mon", "monday", "lun", "lunes"],
  2: ["2", "tue", "tuesday", "mar", "martes"],
  3: ["3", "wed", "wednesday", "mie", "miercoles"],
  4: ["4", "thu", "thursday", "jue", "jueves"],
  5: ["5", "fri", "friday", "vie", "viernes"],
  6: ["6", "sat", "saturday", "sab", "sabado"],
};

function normalizeText(value?: string): string {
  return String(value || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function isPromoActiveNow(promo: PromotionPublicDTO, now = new Date()): boolean {
  if (!promo.active) return false;
  const s = promo.schedule;
  if (!s) return true;
  if (s.startDate && new Date(s.startDate) > now) return false;
  if (s.endDate && new Date(s.endDate) < now) return false;

  if (Array.isArray(s.daysOfWeek) && s.daysOfWeek.length > 0) {
    const todayAliases = DAY_ALIASES[now.getDay()] || [];
    const okDay = s.daysOfWeek.some((d) => todayAliases.includes(normalizeText(d)));
    if (!okDay) return false;
  }

  if (s.startTime && s.endTime && s.startTime.includes(":") && s.endTime.includes(":")) {
    const [sh, sm] = s.startTime.split(":").map(Number);
    const [eh, em] = s.endTime.split(":").map(Number);
    if (!Number.isNaN(sh) && !Number.isNaN(eh)) {
      const curr = now.getHours() * 60 + now.getMinutes();
      const startMin = sh * 60 + (sm || 0);
      const endMin = eh * 60 + (em || 0);
      if (startMin <= endMin) {
        if (curr < startMin || curr > endMin) return false;
      } else if (curr < startMin && curr > endMin) {
        return false;
      }
    }
  }
  return true;
}

function calcPromoPrice(basePrice: number, type: string, value: number): number | null {
  switch (type) {
    case "PERCENT":
      return Math.max(0, Math.round(basePrice * (1 - value / 100) * 100) / 100);
    case "FLAT":
      return Math.max(0, Math.round((basePrice - value) * 100) / 100);
    case "2X1":
    case "CUSTOM":
    default:
      return null;
  }
}

export function buildPromoLabel(type: string, value: number): string {
  switch (type) {
    case "PERCENT":
      return `-${value}%`;
    case "FLAT":
      return `-$${value.toLocaleString("es-AR")}`;
    case "2X1":
      return "2×1";
    case "CUSTOM":
      return "Promo";
    default:
      return "Oferta";
  }
}

export function usePromotions(
  audience: "web" | "app" = "web"
): UsePromotionsState & UsePromotionsActions {
  const [promotions, setPromotions] = useState<PromotionPublicDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const aliveRef = useRef(true);

  const fetchPromotions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getPublicPromotions(audience);
      if (!aliveRef.current) return;
      setPromotions(data);
      setError(null);
    } catch (e) {
      if (!aliveRef.current) return;
      setError(
        e instanceof Error ? e.message : "No se pudieron cargar las promociones"
      );
      setPromotions([]);
    } finally {
      if (aliveRef.current) setLoading(false);
    }
  }, [audience]);

  useEffect(() => {
    aliveRef.current = true;
    fetchPromotions();
    initSocket();
    const unsub = onPricingChange(() => {
      fetchPromotions();
    });
    return () => {
      aliveRef.current = false;
      unsub();
    };
  }, [fetchPromotions]);

  const getProductPromotion = useCallback(
    (productOrId: string | ProductPublicDTO, basePrice: number): ProductPromotion | null => {
      // Fuente autoritativa del backend si viene adjunta en ProductPublicDTO
      if (typeof productOrId === "object") {
        if (productOrId.activePromotion) {
          const ap = productOrId.activePromotion;
          return {
            promoId: ap.id,
            promoName: ap.name,
            type: ap.type,
            value: ap.value,
            promoPrice: ap.promoPrice ?? (ap.type === "2X1" || ap.type === "CUSTOM" ? null : productOrId.dynamicPrice),
            label: buildPromoLabel(ap.type, ap.value),
          };
        }
        // Si backend devolvió activePromotion === null explícito (ej. auto-promociones pausadas), respetarlo
        if (productOrId.activePromotion === null) {
          return null;
        }
      }

      const productId = typeof productOrId === "string" ? productOrId : productOrId.id;
      const productCategory =
        typeof productOrId === "object" ? normalizeText(productOrId.category) : "";
      const now = new Date();

      let best: PromotionPublicDTO | null = null;
      let bestScore = -1;

      for (const promo of promotions) {
        if (!isPromoActiveNow(promo, now)) continue;
        const appProds = promo.applicableProducts || [];
        const appCats = promo.applicableCategories || [];
        const isGlobal = appProds.length === 0 && appCats.length === 0;
        const matchesProd = appProds.some((ap) => ap?.id === productId);
        const matchesCat =
          Boolean(productCategory) &&
          appCats.some((c) => normalizeText(c) === productCategory);

        if (!isGlobal && !matchesProd && !matchesCat) continue;

        const score =
          promo.type === "PERCENT"
            ? promo.value
            : promo.type === "FLAT" && basePrice > 0
              ? (promo.value / basePrice) * 100
              : promo.type === "2X1"
                ? 50
                : 1;

        if (score > bestScore) {
          bestScore = score;
          best = promo;
        }
      }

      if (!best) return null;
      const listPrice =
        typeof productOrId === "object"
          ? (productOrId.multiplierPrice ?? productOrId.price)
          : basePrice;

      return {
        promoId: best.id,
        promoName: best.name,
        type: best.type,
        value: best.value,
        promoPrice: calcPromoPrice(listPrice, best.type, best.value),
        label: buildPromoLabel(best.type, best.value),
      };
    },
    [promotions]
  );

  return {
    promotions,
    loading,
    error,
    hasError: error !== null,
    getProductPromotion,
    retry: fetchPromotions,
  };
}
