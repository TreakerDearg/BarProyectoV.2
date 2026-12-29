import { create } from "zustand";
import type { InventoryItem } from "../types/inventory";

export type InventoryTab = "stock" | "restock" | "analytics";
export type InventoryView = "list" | "grid";
export type InventoryPageView = "list" | "form";

const VIEW_KEY = "nebula_inventory_view_v3";

interface InventoryUiState {
  tab: InventoryTab;
  view: InventoryView;
  pageView: InventoryPageView;
  selectedItem: InventoryItem | null;
  isDrawerOpen: boolean;

  setTab: (tab: InventoryTab) => void;
  setView: (view: InventoryView) => void;
  toggleView: () => void;
  setPageView: (view: InventoryPageView) => void;
  setSelectedItem: (item: InventoryItem | null) => void;
  openDrawer: (item: InventoryItem) => void;
  closeDrawer: () => void;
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

export const useInventoryUiStore = create<InventoryUiState>((set) => ({
  tab: "stock",
  view: stored(VIEW_KEY, ["list", "grid"], "list"),
  pageView: "list",
  selectedItem: null,
  isDrawerOpen: false,

  setTab: (tab) => set({ tab }),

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
      const next: InventoryView = s.view === "grid" ? "list" : "grid";
      try {
        localStorage.setItem(VIEW_KEY, next);
      } catch {
        /* ignore */
      }
      return { view: next };
    }),

  setPageView: (pageView) => set({ pageView }),
  setSelectedItem: (item) => set({ selectedItem: item }),
  openDrawer: (item) => set({ selectedItem: item, isDrawerOpen: true }),
  closeDrawer: () => set({ isDrawerOpen: false, selectedItem: null }),
}));
