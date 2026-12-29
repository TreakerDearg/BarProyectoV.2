import api from "../../../services/api";
import { getSocket } from "../../../services/socket";
import type {
  RedeemTicketResponse,
  RouletteConfig,
  RouletteDrink,
  RouletteLogEntry,
  RouletteRarity,
  RouletteSpinResult,
} from "../types/roulette";

export type { RouletteConfig, RouletteLogEntry as RouletteLog };

const safeRequest = async <T>(promise: Promise<{ data: unknown }>): Promise<T> => {
  try {
    const { data } = await promise;
    return data as T;
  } catch (error: unknown) {
    const errorRecord = error as {
      response?: { data?: { error?: string; message?: string } };
      message?: string;
    };
    const msg =
      errorRecord.response?.data?.message ||
      errorRecord.response?.data?.error ||
      errorRecord.message ||
      "Error inesperado en el servidor";

    throw new Error(msg);
  }
};

const BASE = "/roulette";

/* ==============================
   SOCKET MANAGER (ref-safe cleanup)
============================== */
type AnyHandler = (...args: never[]) => void;

export const rouletteSocket = {
  onSpin: (cb: (data: RouletteSpinResult) => void) => {
    const socket = getSocket();
    if (!socket) return () => {};
    const handler = (data: RouletteSpinResult) => {
      if (data?.result?._id) cb(data);
    };
    socket.on("roulette:spin", handler);
    return () => socket.off("roulette:spin", handler as AnyHandler);
  },

  onUpdate: (cb: (data: RouletteDrink[]) => void) => {
    const socket = getSocket();
    if (!socket) return () => {};
    const handler = (data: RouletteDrink[]) => {
      if (Array.isArray(data)) cb(data);
    };
    socket.on("roulette:update", handler);
    return () => socket.off("roulette:update", handler as AnyHandler);
  },

  onDeleted: (cb: (data: { id: string }) => void) => {
    const socket = getSocket();
    if (!socket) return () => {};
    const handler = (data: { id: string }) => {
      if (data?.id) cb(data);
    };
    socket.on("roulette:deleted", handler);
    return () => socket.off("roulette:deleted", handler as AnyHandler);
  },

  onLog: (cb: (log: RouletteLogEntry) => void) => {
    const socket = getSocket();
    if (!socket) return () => {};
    const handler = (log: RouletteLogEntry) => {
      if (log?._id) cb(log);
    };
    socket.on("roulette:log", handler);
    return () => socket.off("roulette:log", handler as AnyHandler);
  },

  onConfigUpdate: (cb: (config: RouletteConfig) => void) => {
    const socket = getSocket();
    if (!socket) return () => {};
    const handler = (config: RouletteConfig) => {
      if (config?.pityThresholds) cb(config);
    };
    socket.on("roulette:config:update", handler);
    return () => socket.off("roulette:config:update", handler as AnyHandler);
  },

  onJackpot: (cb: (data: { drinkName: string; rarity: RouletteRarity; timestamp: number }) => void) => {
    const socket = getSocket();
    if (!socket) return () => {};
    socket.on("roulette:jackpot_alert", cb);
    return () => socket.off("roulette:jackpot_alert", cb as AnyHandler);
  },

  onTicketEvent: (cb: (event: "generated" | "redeemed", payload: Record<string, unknown>) => void) => {
    const socket = getSocket();
    if (!socket) return () => {};
    const onGen = (payload: Record<string, unknown>) => cb("generated", payload);
    const onRed = (payload: Record<string, unknown>) => cb("redeemed", payload);
    socket.on("roulette:ticket", onGen);
    socket.on("roulette:redeemed", onRed);
    return () => {
      socket.off("roulette:ticket", onGen as AnyHandler);
      socket.off("roulette:redeemed", onRed as AnyHandler);
    };
  },
};

/* ==============================
   API - DRINKS
============================== */
export const getRouletteDrinks = async (): Promise<RouletteDrink[]> => {
  const data = await safeRequest<RouletteDrink[]>(api.get(`${BASE}?withRecipes=true`));
  return Array.isArray(data) ? data : [];
};

export const createRouletteDrink = async (
  drink: Partial<RouletteDrink>
): Promise<RouletteDrink> => {
  if (!drink?.name || !drink?.weight) {
    throw new Error("Nombre y peso son obligatorios");
  }
  return safeRequest<RouletteDrink>(api.post(BASE, drink));
};

export const updateRouletteDrink = async (
  id: string,
  updates: Partial<RouletteDrink>
): Promise<RouletteDrink> => {
  if (!id) throw new Error("ID inválido");
  return safeRequest<RouletteDrink>(api.patch(`${BASE}/${id}`, updates));
};

export const deleteRouletteDrink = async (id: string) => {
  if (!id) throw new Error("ID inválido");
  return safeRequest<{ id: string; deleted: boolean }>(api.delete(`${BASE}/${id}`));
};

export const batchUpdateRouletteDrinks = async (
  updates: Array<{
    id: string;
    weight?: number;
    active?: boolean;
    rarity?: RouletteRarity;
    category?: string;
    color?: string;
  }>
): Promise<{ success: boolean; modifiedCount: number; drinks?: RouletteDrink[] }> => {
  if (!Array.isArray(updates) || updates.length === 0) {
    throw new Error("Updates array is required");
  }
  return safeRequest(api.patch(`${BASE}/batch`, { updates }));
};

/* ==============================
   API - SPIN & LOGS
============================== */
export const spinRoulette = async (isPublic = false): Promise<RouletteSpinResult> => {
  const endpoint = isPublic ? `${BASE}/public/spin` : `${BASE}/spin`;
  return safeRequest<RouletteSpinResult>(api.post(endpoint));
};

export const getRouletteLogs = async (params?: {
  type?: string;
  rarity?: string;
  limit?: number;
}): Promise<RouletteLogEntry[]> => {
  const query = new URLSearchParams();
  if (params?.type && params.type !== "all") query.set("type", params.type);
  if (params?.rarity && params.rarity !== "all") query.set("rarity", params.rarity);
  if (params?.limit) query.set("limit", String(params.limit));
  const qs = query.toString();
  const data = await safeRequest<RouletteLogEntry[]>(api.get(`${BASE}/logs${qs ? `?${qs}` : ""}`));
  return Array.isArray(data) ? data : [];
};

/* ==============================
   API - SIMULATE (MONTE CARLO)
============================== */
export interface SimulationResult {
  iterations: number;
  kpiScoreSimulated: number | null;
  items: Array<{
    _id: string;
    name: string;
    rarity: RouletteRarity;
    category: string;
    color: string;
    baseWeight: number;
    stockMultiplier: number;
    luckMultiplier: number;
    calculatedWeight: number;
    theoreticalProbability: number;
    simulatedWins: number;
    simulatedProbability: number;
    deviation: number;
  }>;
  rarityStats: Record<
    string,
    { theoretical: number; simulated: number; wins: number; deviation: number }
  >;
  audit: {
    averageDeviation: number;
    chiSquare: number;
    isStatisticallyStable: boolean;
    recommendation: string;
  };
}

export const simulateRoulette = async (
  iterations: number,
  kpiScore: number | null,
  customWeights?: Record<string, number>
): Promise<SimulationResult> => {
  return safeRequest<SimulationResult>(
    api.post(`${BASE}/simulate`, { iterations, kpiScore, customWeights })
  );
};

/* ==============================
   API - CONFIG & STAFF STATS
============================== */
export const getRouletteConfig = async (): Promise<RouletteConfig> => {
  return safeRequest<RouletteConfig>(api.get(`${BASE}/config`));
};

export const updateRouletteConfig = async (config: RouletteConfig): Promise<RouletteConfig> => {
  return safeRequest<RouletteConfig>(api.put(`${BASE}/config`, config));
};

export interface EmployeeRouletteStats {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    shift: string | null;
    kpiScore: number | null;
    hasLuckBuff: boolean;
    luckMultiplier: number;
  };
  stats: {
    totalSpins: number;
    spinsSinceCommon: number;
    spinsSinceRare: number;
    spinsSinceEpic: number;
    spinsSinceLegendary: number;
    prizesWon: {
      common: number;
      rare: number;
      epic: number;
      legendary: number;
    };
    pityActive: boolean;
    pityTargetRarity: string | null;
    nextRarePity: number;
    nextEpicPity: number;
    nextLegendaryPity: number;
  };
}

export const getAllUserRouletteStats = async (): Promise<EmployeeRouletteStats[]> => {
  const data = await safeRequest<EmployeeRouletteStats[]>(api.get(`${BASE}/employees-stats`));
  return Array.isArray(data) ? data : [];
};

/* ==============================
   API - TICKETS VIP
============================== */
export const redeemRouletteTicket = async (ticket: string): Promise<RedeemTicketResponse> => {
  return safeRequest<RedeemTicketResponse>(api.post(`${BASE}/redeem-ticket`, { ticket }));
};
