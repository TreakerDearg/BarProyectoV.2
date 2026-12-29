import { create } from "zustand";
import { getSystemConfig, type SystemConfig } from "../modules/admin/services/configService";

export type UiDensity = "comfortable" | "compact";

const PREFS_KEY = "bartender_station_prefs_v1";

interface StationPrefs {
  soundEnabled: boolean;
  density: UiDensity;
}

function readStationPrefs(): StationPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StationPrefs>;
      return {
        soundEnabled: parsed.soundEnabled !== false,
        density: parsed.density === "compact" ? "compact" : "comfortable",
      };
    }
  } catch {
    // ignore storage errors
  }
  return { soundEnabled: true, density: "comfortable" };
}

function saveStationPrefs(prefs: StationPrefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

interface ConfigState {
  config: SystemConfig | null;
  loaded: boolean;
  soundEnabled: boolean;
  density: UiDensity;
  setConfig: (config: SystemConfig) => void;
  fetchConfig: () => Promise<void>;
  setSoundEnabled: (enabled: boolean) => void;
  setDensity: (density: UiDensity) => void;
  formatMoney: (value: number | null | undefined) => string;
}

const initialPrefs = readStationPrefs();

export const useConfigStore = create<ConfigState>((set, get) => ({
  config: null,
  loaded: false,
  soundEnabled: initialPrefs.soundEnabled,
  density: initialPrefs.density,

  setConfig: (config) => set({ config, loaded: true }),

  fetchConfig: async () => {
    try {
      const data = await getSystemConfig();
      if (data) set({ config: data, loaded: true });
    } catch {
      set({ loaded: true });
    }
  },

  setSoundEnabled: (soundEnabled) => {
    const next = { soundEnabled, density: get().density };
    saveStationPrefs(next);
    set({ soundEnabled });
  },

  setDensity: (density) => {
    const next = { soundEnabled: get().soundEnabled, density };
    saveStationPrefs(next);
    set({ density });
  },

  formatMoney: (value) => {
    const num = Number(value ?? 0);
    if (!Number.isFinite(num)) return "$0";
    const business = get().config?.business;
    const symbol = business?.currencySymbol || "$";
    const formatted = Math.round(num).toLocaleString("es-AR");
    return business?.currencyPosition === "after"
      ? `${formatted} ${symbol}`
      : `${symbol}${formatted}`;
  },
}));
