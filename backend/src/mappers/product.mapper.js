/**
 * Product Mapper - Transforma MongoDB models a Public DTOs
 */

export function toProductPublicDTO(product, pricingOrPrice = null) {
  if (!product) return null;

  const basePrice = Number(product.price || 0);
  const isBreakdown =
    pricingOrPrice && typeof pricingOrPrice === "object" && pricingOrPrice.finalPrice !== undefined;

  const dynamicPrice = isBreakdown
    ? pricingOrPrice.finalPrice
    : pricingOrPrice !== null && pricingOrPrice !== undefined
      ? Number(pricingOrPrice)
      : basePrice;

  const multiplierPrice = isBreakdown ? pricingOrPrice.multiplierPrice : basePrice;
  const pricingMultiplier = isBreakdown ? pricingOrPrice.multiplier : 1;
  const activePromotion = isBreakdown ? pricingOrPrice.activePromotion : null;

  return {
    id: product._id?.toString() || product.id || "",
    name: product.name || "",
    description: product.description || "",
    price: basePrice,
    dynamicPrice,
    multiplierPrice,
    pricingMultiplier,
    activePromotion,
    image: product.image || "",
    type: product.type || "drink",
    drinkStyle: product.drinkStyle || "classic",
    available: product.available !== undefined ? product.available : true,
    featured: product.featured || false,
    category: product.category || "",
    tags: product.tags || [],
    dietaryRestrictions: product.dietaryRestrictions || [],
  };
}

/**
 * ProductListPublicDTO - Para listas de productos (optimizado)
 */
export function toProductListPublicDTO(products, pricingSource = null) {
  if (!Array.isArray(products)) return [];

  const getPricingFor = (product, index) => {
    const id = product?._id?.toString?.() || product?.id?.toString?.() || "";
    if (pricingSource instanceof Map) {
      return pricingSource.get(id) ?? null;
    }
    if (Array.isArray(pricingSource)) {
      return pricingSource[index] ?? null;
    }
    return null;
  };

  return products
    .map((product, index) => toProductPublicDTO(product, getPricingFor(product, index)))
    .filter(Boolean);
}
