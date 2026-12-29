import { create } from "zustand";
import type { Product } from "../../../types/product";

export type ProductView = "grid" | "list";
export type ProductTypeFilter = "all" | "drink" | "food" | "unavailable";
export type ProductSortBy =
  | "name_asc"
  | "price_desc"
  | "price_asc"
  | "margin_desc"
  | "margin_asc";
export type ProductPageView = "list" | "form";

const VIEW_KEY = "nebula_product_view_v3";
const CAT_KEY = "nebula_product_cat";
const SORT_KEY = "nebula_product_sort_v1";

interface ProductUiState {
  view: ProductView;
  pageView: ProductPageView;
  selectedProduct: Product | null;
  isDrawerOpen: boolean;
  activeCategory: string;
  typeFilter: ProductTypeFilter;
  sortBy: ProductSortBy;

  setView: (view: ProductView) => void;
  toggleView: () => void;
  setPageView: (view: ProductPageView) => void;
  setSelectedProduct: (product: Product | null) => void;
  openDrawer: (product: Product) => void;
  closeDrawer: () => void;
  setActiveCategory: (cat: string) => void;
  setTypeFilter: (filter: ProductTypeFilter) => void;
  setSortBy: (sort: ProductSortBy) => void;
}

function stored<T extends string>(key: string, allowed: T[], fallback: T): T {
  try {
    const v = localStorage.getItem(key) as T | null;
    if (v && allowed.includes(v)) return v;
  } catch {
    /* ignore */
  }
  return fallback;
}

export const useProductUiStore = create<ProductUiState>((set) => ({
  view: stored(VIEW_KEY, ["grid", "list"], "grid"),
  pageView: "list",
  selectedProduct: null,
  isDrawerOpen: false,
  activeCategory: (() => {
    try {
      return localStorage.getItem(CAT_KEY) || "";
    } catch {
      return "";
    }
  })(),
  typeFilter: "all",
  sortBy: stored(
    SORT_KEY,
    ["name_asc", "price_desc", "price_asc", "margin_desc", "margin_asc"],
    "name_asc"
  ),

  setView: (view) => {
    try {
      localStorage.setItem(VIEW_KEY, view);
    } catch {
      /* ignore */
    }
    set({ view });
  },

  toggleView: () =>
    set((s) => {
      const next: ProductView = s.view === "grid" ? "list" : "grid";
      try {
        localStorage.setItem(VIEW_KEY, next);
      } catch {
        /* ignore */
      }
      return { view: next };
    }),

  setPageView: (pageView) => set({ pageView }),
  setSelectedProduct: (p) => set({ selectedProduct: p }),
  openDrawer: (product) => set({ selectedProduct: product, isDrawerOpen: true }),
  closeDrawer: () => set({ isDrawerOpen: false, selectedProduct: null }),

  setActiveCategory: (cat) => {
    try {
      localStorage.setItem(CAT_KEY, cat);
    } catch {
      /* ignore */
    }
    set({ activeCategory: cat });
  },

  setTypeFilter: (typeFilter) => set({ typeFilter }),

  setSortBy: (sortBy) => {
    try {
      localStorage.setItem(SORT_KEY, sortBy);
    } catch {
      /* ignore */
    }
    set({ sortBy });
  },
}));
