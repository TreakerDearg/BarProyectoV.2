import type { ProductPublicDTO } from "../types/api";

export interface ProductPricingDisplay {
  currentPrice: number;
  listPrice: number;
  strikePrice: number | null;
  badgeLabel: string | null;
  promoName?: string;
  promoType?: string;
  hasPromo: boolean;
}

export function formatPromoBadge(type?: string, value?: number): string | null {
  if (!type) return null;
  switch (type) {
    case "PERCENT":
      return `-${value ?? 0}%`;
    case "FLAT":
      return `-$${Number(value ?? 0).toLocaleString("es-AR")}`;
    case "2X1":
      return "2×1";
    case "CUSTOM":
      return "PROMO";
    default:
      return "OFERTA";
  }
}

export function getProductPricingDisplay(product: ProductPublicDTO): ProductPricingDisplay {
  const listPrice = Number(product.multiplierPrice ?? product.price ?? 0);
  const currentPrice = Number(product.dynamicPrice ?? product.price ?? 0);
  const promo = product.activePromotion ?? null;

  const strikePrice =
    currentPrice < listPrice
      ? listPrice
      : !promo && currentPrice < product.price
        ? product.price
        : null;

  let badgeLabel = promo ? formatPromoBadge(promo.type, promo.value) : null;
  if (!badgeLabel && strikePrice != null && strikePrice > 0) {
    const pct = Math.round((1 - currentPrice / strikePrice) * 100);
    if (pct > 0) badgeLabel = `-${pct}%`;
  }

  return {
    currentPrice,
    listPrice,
    strikePrice,
    badgeLabel,
    promoName: promo?.name,
    promoType: promo?.type,
    hasPromo: Boolean(promo || strikePrice != null),
  };
}
