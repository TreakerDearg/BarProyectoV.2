import { create } from "zustand";
import type { DashboardMode, DashboardView } from "../types/dashboard.types";

export type { DashboardMode, DashboardView };
export type DashboardTab = DashboardView;

const MODE_KEY = "bartender_dashboard_mode_v3";
const VIEW_KEY = "bartender_dashboard_view_v3";
const RANGE_KEY = "bartender_dashboard_range_v3";

interface DashboardUiState {
  mode: DashboardMode;
  view: DashboardView;
  range: string;
  setMode: (mode: DashboardMode) => void;
  setView: (view: DashboardView) => void;
  setRange: (range: string) => void;
}

function readMode(): DashboardMode {
  try {
    const v = localStorage.getItem(MODE_KEY) ?? localStorage.getItem("nebula_dashboard_mode_v2");
    if (v === "simple" || v === "medium" || v === "advanced") return v;
  } catch {
    /* ignore */
  }
  return "medium";
}

function readView(): DashboardView {
  try {
    const v = localStorage.getItem(VIEW_KEY) ?? localStorage.getItem("nebula_dashboard_view");
    if (v === "operation" || v === "analytics" || v === "inventory") return v;
  } catch {
    /* ignore */
  }
  return "operation";
}

function readRange(): string {
  try {
    const v = localStorage.getItem(RANGE_KEY);
    if (v === "1" || v === "7" || v === "30" || v === "90") return v;
  } catch {
    /* ignore */
  }
  return "7";
}

export const useDashboardUiStore = create<DashboardUiState>((set) => ({
  mode: readMode(),
  view: readView(),
  range: readRange(),

  setMode: (mode) => {
    try {
      localStorage.setItem(MODE_KEY, mode);
    } catch {
      /* ignore */
    }
    set({ mode });
  },

  setView: (view) => {
    try {
      localStorage.setItem(VIEW_KEY, view);
    } catch {
      /* ignore */
    }
    set({ view });
  },

  setRange: (range) => {
    try {
      localStorage.setItem(RANGE_KEY, range);
    } catch {
      /* ignore */
    }
    set({ range });
  },
}));
