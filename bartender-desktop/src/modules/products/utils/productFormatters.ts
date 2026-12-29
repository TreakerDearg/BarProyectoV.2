import type { Product } from "../../../types/product";

export function formatProductPrice(value: number | undefined | null): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "$0";
  return `$${Math.round(num).toLocaleString("es-AR")}`;
}

const SMALL_WORDS = new Set(["de", "del", "la", "las", "el", "los", "y", "e", "o", "u", "con", "sin", "al", "en"]);

export function formatNaturalTitle(raw?: string | null): string {
  if (!raw) return "";
  const cleaned = raw.trim().replace(/\s+/g, " ");
  if (!cleaned) return "";
  return cleaned
    .split(" ")
    .map((word, index) => {
      const lower = word.toLowerCase();
      if (index > 0 && SMALL_WORDS.has(lower)) return lower;
      if (word === "&") return "&";
      if (word.length <= 2 && word === word.toUpperCase() && /^[A-ZÁÉÍÓÚÑ]+$/.test(word)) {
        return word;
      }
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

export function getEffectivePrice(product: Product): number {
  if (typeof product.dynamicPrice === "number" && product.dynamicPrice > 0) {
    return product.dynamicPrice;
  }
  return Number(product.price || 0);
}

export function computeProductMargin(
  price: number | undefined | null,
  cost: number | undefined | null
): number | null {
  const p = Number(price ?? 0);
  const c = Number(cost ?? 0);
  if (p <= 0 || c <= 0) return null;
  return Math.round(((p - c) / p) * 100);
}

export function getMarginToneClass(margin: number | null): string {
  if (margin === null) return "text-[var(--dash-text-muted)]";
  if (margin >= 60) return "text-[var(--dash-success-text)]";
  if (margin >= 35) return "text-[var(--dash-gold-text)]";
  return "text-[var(--dash-danger-text)]";
}

export function getPromoBadgeLabel(product: Product): string | null {
  const promo = product.activePromotion;
  if (!promo) return null;
  if (promo.type === "PERCENT") return `-${promo.value}%`;
  if (promo.type === "FLAT") return `-${formatProductPrice(promo.value)}`;
  if (promo.type === "2X1") return "2×1";
  return promo.name || "Promo";
}

export function getRecipeIntegrityStatus(product: Product): {
  linked: boolean;
  label: string;
  count: number;
} {
  const count = product.recipe?.ingredients?.length ?? 0;
  const linked = Boolean(product.hasRecipe || product.recipeId || count > 0);
  return {
    linked,
    label: linked ? "Vinculada" : "Sin receta",
    count,
  };
}

export function getDietaryLabel(code: string): string {
  const map: Record<string, string> = {
    vegan: "Vegano",
    vegetarian: "Vegetariano",
    "gluten-free": "Sin gluten",
    "dairy-free": "Sin lácteos",
    "nut-free": "Sin frutos secos",
    "sugar-free": "Sin azúcar",
  };
  return map[code] || code;
}
