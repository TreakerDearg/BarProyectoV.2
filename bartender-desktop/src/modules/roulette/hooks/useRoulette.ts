import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import {
  getRouletteDrinks,
  getRouletteConfig,
  getRouletteLogs,
  createRouletteDrink,
  updateRouletteDrink,
  deleteRouletteDrink,
  batchUpdateRouletteDrinks,
  spinRoulette,
  rouletteSocket,
} from "../services/rouletteService";
import type {
  RouletteConfig,
  RouletteDrink,
  RouletteLogEntry,
  RouletteRarity,
  RouletteSpinResult,
  SpinPhase,
} from "../types/roulette";
import {
  DEFAULT_CONFIG,
  buildWheelSlices,
  calculateTargetAngleFromSlices,
  enrichDrinksWithProbabilities,
} from "../utils/rouletteMath";

const MAX_LOGS = 120;

export const useRoulette = () => {
  const [rawDrinks, setRawDrinks] = useState<RouletteDrink[]>([]);
  const [config, setConfig] = useState<RouletteConfig>(DEFAULT_CONFIG);
  const [logs, setLogs] = useState<RouletteLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Spin state machine
  const [phase, setPhase] = useState<SpinPhase>("idle");
  const [pendingResult, setPendingResult] = useState<RouletteSpinResult | null>(null);
  const [revealedResult, setRevealedResult] = useState<RouletteSpinResult | null>(null);
  const [targetAngle, setTargetAngle] = useState<number | null>(null);

  const drinksRef = useRef<RouletteDrink[]>([]);
  const pendingResultRef = useRef<RouletteSpinResult | null>(null);
  const landingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Always compute derived effectiveWeight + probability cleanly from baseWeight + rarityModifiers
  const drinks = useMemo(
    () => enrichDrinksWithProbabilities(rawDrinks, config),
    [rawDrinks, config]
  );

  useEffect(() => {
    drinksRef.current = drinks;
  }, [drinks]);

  const wheelSlices = useMemo(() => buildWheelSlices(drinks), [drinks]);
  const wheelSlicesRef = useRef(wheelSlices);
  useEffect(() => {
    wheelSlicesRef.current = wheelSlices;
  }, [wheelSlices]);

  const spinning = phase !== "idle" && phase !== "revealed";
  const lastResult = revealedResult;

  const pushLocalLog = useCallback(
    (type: RouletteLogEntry["type"], message: string) => {
      setLogs((prev) => {
        if (prev[0]?.message === message) return prev;
        const entry: RouletteLogEntry = {
          _id: `local-${crypto.randomUUID()}`,
          type,
          message,
          location: "desktop",
          createdAt: new Date().toISOString(),
        };
        return [entry, ...prev.slice(0, MAX_LOGS - 1)];
      });
    },
    []
  );

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setLoadError(null);
    try {
      const [drinksData, configData, logsData] = await Promise.all([
        getRouletteDrinks(),
        getRouletteConfig().catch(() => DEFAULT_CONFIG),
        getRouletteLogs({ limit: 80 }).catch(() => []),
      ]);
      setRawDrinks(drinksData);
      setConfig(configData);
      setLogs(logsData);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "No se pudo cargar la ruleta";
      setLoadError(msg);
      pushLocalLog("system", `Error al sincronizar: ${msg}`);
    } finally {
      setLoading(false);
    }
  }, [pushLocalLog]);

  const refreshLogs = useCallback(async () => {
    try {
      const logsData = await getRouletteLogs({ limit: 80 });
      setLogs(logsData);
    } catch {
      // Keep existing logs
    }
  }, []);

  const create = useCallback(
    async (drink: Partial<RouletteDrink>) => {
      const productId =
        drink.product && typeof drink.product === "object"
          ? drink.product._id
          : typeof drink.product === "string"
          ? drink.product
          : null;
      const normalizedName = (drink.name || "").trim().toLowerCase();

      if (!normalizedName) {
        return { success: false, error: "missing_name" as const };
      }

      const duplicate = drinksRef.current.find((d) => {
        const dProdId =
          d.product && typeof d.product === "object"
            ? d.product._id
            : typeof d.product === "string"
            ? d.product
            : null;
        if (productId && dProdId && dProdId === productId) return true;
        return d.name.trim().toLowerCase() === normalizedName;
      });

      if (duplicate) {
        return { success: false, error: "duplicate" as const };
      }

      const payload: Partial<RouletteDrink> = {
        ...drink,
        name: normalizedName,
        weight: Math.max(1, Math.min(1000, Math.round(drink.weight ?? 10))),
        rarity: drink.rarity ?? "COMMON",
        active: drink.active !== undefined ? drink.active : true,
      };

      try {
        const created = await createRouletteDrink(payload);
        setRawDrinks((prev) => {
          const exists = prev.some((d) => d._id === created._id);
          return exists ? prev.map((d) => (d._id === created._id ? created : d)) : [...prev, created];
        });
        return { success: true, drink: created };
      } catch (err) {
        return {
          success: false,
          error: err instanceof Error ? err.message : "Error al crear trago",
        };
      }
    },
    []
  );

  const update = useCallback(
    async (id: string, updates: Partial<RouletteDrink>) => {
      let snapshot: RouletteDrink[] = [];
      setRawDrinks((prev) => {
        snapshot = prev;
        return prev.map((d) =>
          d._id === id
            ? {
                ...d,
                ...updates,
                baseWeight: updates.weight ?? d.baseWeight,
              }
            : d
        );
      });

      try {
        const serverDrink = await updateRouletteDrink(id, updates);
        setRawDrinks((prev) => prev.map((d) => (d._id === id ? serverDrink : d)));
        return { success: true, drink: serverDrink };
      } catch (err) {
        setRawDrinks(snapshot);
        const msg = err instanceof Error ? err.message : "Error al actualizar";
        pushLocalLog("system", `Error en actualización: ${msg}`);
        return { success: false, error: msg };
      }
    },
    [pushLocalLog]
  );

  const batchUpdate = useCallback(
    async (
      updates: Array<{
        id: string;
        weight?: number;
        active?: boolean;
        rarity?: RouletteRarity;
        category?: string;
        color?: string;
      }>
    ) => {
      if (!updates.length) return { success: false, error: "Sin cambios" };

      const map = new Map(updates.map((u) => [u.id, u]));
      let snapshot: RouletteDrink[] = [];
      setRawDrinks((prev) => {
        snapshot = prev;
        return prev.map((d) => {
          const patch = map.get(d._id);
          if (!patch) return d;
          return {
            ...d,
            ...(patch.weight !== undefined ? { weight: patch.weight, baseWeight: patch.weight } : {}),
            ...(patch.active !== undefined ? { active: patch.active } : {}),
            ...(patch.rarity !== undefined ? { rarity: patch.rarity } : {}),
            ...(patch.category !== undefined ? { category: patch.category as RouletteDrink["category"] } : {}),
            ...(patch.color !== undefined ? { color: patch.color } : {}),
          };
        });
      });

      try {
        const res = await batchUpdateRouletteDrinks(updates);
        if (Array.isArray(res.drinks)) {
          setRawDrinks(res.drinks);
        }
        return { success: true, modifiedCount: res.modifiedCount };
      } catch (err) {
        setRawDrinks(snapshot);
        const msg = err instanceof Error ? err.message : "Error en actualización masiva";
        pushLocalLog("system", msg);
        return { success: false, error: msg };
      }
    },
    [pushLocalLog]
  );

  const remove = useCallback(async (id: string) => {
    const target = drinksRef.current.find((d) => d._id === id);
    if (!target) return { success: false, error: "not_found" };

    const activeCount = drinksRef.current.filter((d) => d.active).length;
    if (activeCount <= 1 && target.active) {
      return { success: false, error: "last_active" };
    }

    let snapshot: RouletteDrink[] = [];
    setRawDrinks((prev) => {
      snapshot = prev;
      return prev.filter((d) => d._id !== id);
    });

    try {
      await deleteRouletteDrink(id);
      return { success: true };
    } catch (err) {
      setRawDrinks(snapshot);
      return {
        success: false,
        error: err instanceof Error ? err.message : "Error al eliminar",
      };
    }
  }, []);

  const spin = useCallback(async () => {
    if (phase !== "idle" && phase !== "revealed") return;

    setPhase("launching");
    await new Promise<void>((resolve) => setTimeout(resolve, 120));
    setPhase("spinning");

    try {
      const result = await spinRoulette();
      const angle = calculateTargetAngleFromSlices(wheelSlicesRef.current, result.result._id);

      setPendingResult(result);
      pendingResultRef.current = result;
      setTargetAngle(angle);
      setPhase("revealing");

      setRawDrinks((prev) =>
        prev.map((d) =>
          d._id === result.result._id
            ? {
                ...d,
                totalSpins: (d.totalSpins ?? 0) + 1,
                totalWins: (d.totalWins ?? 0) + 1,
                lastSelectedAt: new Date().toISOString(),
              }
            : d
        )
      );

      return result;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error al girar la ruleta";
      pushLocalLog("system", msg);
      setPhase("idle");
      return undefined;
    }
  }, [phase, pushLocalLog]);

  const onWheelLanded = useCallback(() => {
    setPhase("landing");
    if (landingTimerRef.current) clearTimeout(landingTimerRef.current);

    landingTimerRef.current = setTimeout(() => {
      const result = pendingResultRef.current;
      setRevealedResult(result);
      setPendingResult(null);
      pendingResultRef.current = null;
      setPhase("revealed");
    }, 320);
  }, []);

  useEffect(() => {
    return () => {
      if (landingTimerRef.current) clearTimeout(landingTimerRef.current);
    };
  }, []);

  // Realtime socket sync (with exact handler cleanup)
  useEffect(() => {
    const offUpdate = rouletteSocket.onUpdate((data) => {
      setRawDrinks((prev) => {
        if (data.length > 1) return data;
        const map = new Map(prev.map((d) => [d._id, d]));
        data.forEach((d) => map.set(d._id, d));
        return Array.from(map.values());
      });
    });

    const offDeleted = rouletteSocket.onDeleted(({ id }) => {
      setRawDrinks((prev) => prev.filter((d) => d._id !== id));
    });

    const offSpin = rouletteSocket.onSpin((result) => {
      setRevealedResult((prev) => prev?.result._id === result.result._id && pendingResultRef.current ? prev : result);
    });

    const offLog = rouletteSocket.onLog((log) => {
      setLogs((prev) => {
        if (prev.some((l) => l._id === log._id)) return prev;
        return [log, ...prev.slice(0, MAX_LOGS - 1)];
      });
    });

    const offConfig = rouletteSocket.onConfigUpdate((nextConfig) => {
      setConfig(nextConfig);
    });

    return () => {
      offUpdate();
      offDeleted();
      offSpin();
      offLog();
      offConfig();
    };
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const totalWeight = useMemo(
    () => drinks.filter((d) => d.active).reduce((sum, d) => sum + (d.effectiveWeight ?? d.weight), 0),
    [drinks]
  );

  return {
    drinks,
    wheelSlices,
    config,
    setConfig,
    logs,
    loading,
    loadError,
    phase,
    pendingResult,
    revealedResult,
    targetAngle,
    onWheelLanded,
    spinning,
    lastResult,
    totalWeight,
    actions: {
      load,
      refreshLogs,
      create,
      update,
      batchUpdate,
      remove,
      spin,
    },
  };
};
