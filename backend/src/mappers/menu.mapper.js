/**
 * Menu Mapper - Transforma MongoDB models a Public DTOs
 */

import { toProductPublicDTO } from "./product.mapper.js";

export function toMenuPublicDTO(menu, pricingMap = null) {
  if (!menu) return null;

  return {
    id: menu._id?.toString() || "",
    name: menu.name || "",
    slug: menu.slug || "",
    description: menu.description || "",
    image: menu.image || "",
    type: menu.type || "mixed",
    drinkStyle: menu.drinkStyle || "mixed",
    featured: menu.featured || false,
    minPrice: menu.minPrice || 0,
    maxPrice: menu.maxPrice || 0,
    categories: (menu.categories || []).map((category) =>
      toMenuCategoryPublicDTO(category, pricingMap)
    ),
  };
}

export function toMenuCategoryPublicDTO(category, pricingMap = null) {
  if (!category) return null;

  return {
    id: category._id?.toString() || "",
    name: category.name || "",
    description: category.description || "",
    image: category.image || "",
    order: category.order || 0,
    products: (category.products || []).map((product) =>
      toMenuProductPublicDTO(product, pricingMap)
    ),
  };
}

export function toMenuProductPublicDTO(menuProduct, pricingMap = null) {
  if (!menuProduct) return null;

  const rawProduct = menuProduct.product;
  const prodId = rawProduct?._id?.toString?.() || rawProduct?.id?.toString?.() || "";
  const pricing = pricingMap instanceof Map && prodId ? pricingMap.get(prodId) ?? null : null;

  return {
    product: rawProduct ? toProductPublicDTO(rawProduct, pricing) : null,
    price: menuProduct.price || null,
    available: menuProduct.available !== undefined ? menuProduct.available : true,
    featured: menuProduct.featured || false,
    order: menuProduct.order || 0,
  };
}

export function toMenuListPublicDTO(menus, pricingMap = null) {
  if (!Array.isArray(menus)) return [];

  return menus.map((menu) => toMenuPublicDTO(menu, pricingMap)).filter(Boolean);
}
