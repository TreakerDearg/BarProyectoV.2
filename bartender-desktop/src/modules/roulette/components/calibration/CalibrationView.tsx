import { useMemo, useState } from "react";
import { Sliders, Wand2, BarChart2, Play, RefreshCw, ArrowRight, Check } from "lucide-react";
import type {
  RouletteConfig,
  RouletteDrink,
  RouletteLogEntry,
  RouletteRarity,
  RouletteTab,
} from "../../types/roulette";
import { simulateRoulette, type SimulationResult } from "../../services/rouletteService";
import {
  CATEGORY_LABELS,
  RARITY_META,
  RARITY_ORDER,
  buildPresetProjections,
  getLinkedProduct,
} from "../../utils/rouletteMath";
import RarityBadge from "../RarityBadge";
import DistributionDonut from "./DistributionDonut";

type SubTab = "weights" | "presets" | "simulator";

interface CalibrationViewProps {
  drinks: RouletteDrink[];
  config: RouletteConfig;
  logs: RouletteLogEntry[];
  onUpdate: (id: string, updates: Partial<RouletteDrink>) => Promise<unknown>;
  onBatchUpdate: (
    updates: Array<{ id: string; weight?: number; active?: boolean; rarity?: RouletteRarity }>
  ) => Promise<{ success: boolean; error?: string }>;
  onNavigateTab: (tab: RouletteTab) => void;
  onNotify: (type: "success" | "error", title: string, message: string) => void;
}

function MiniDistributionBar({ drinks }: { drinks: RouletteDrink[] }) {
  const active = drinks.filter((d) => d && d.active);
  const total = active.reduce((sum, d) => sum + (d.probability ?? 0), 0) || 1;
  return (
    <div className="flex h-2 w-full rounded-full overflow-hidden gap-px bg-[var(--dash-surface-subtle)] border border-[var(--dash-border)]">
      {active.map((d) => {
        const meta = RARITY_META[d.rarity] ?? RARITY_META.COMMON;
        const width = ((d.probability ?? 0) / total) * 100;
        if (width <= 0) return null;
        return (
          <div
            key={d._id}
            title={`${d.name}: ${(d.probability ?? 0).toFixed(1)}%`}
            className="h-full transition-all duration-300"
            style={{ width: `${width}%`, backgroundColor: meta.hex }}
          />
        );
      })}
    </div>
  );
}

export default function CalibrationView({
  drinks,
  config,
  logs,
  onUpdate,
  onBatchUpdate,
  onNavigateTab,
  onNotify,
}: CalibrationViewProps) {
  const [subTab, setSubTab] = useState<SubTab>("weights");
  const [filterRarity, setFilterRarity] = useState<RouletteRarity | "all">("all");
  const [busyBatch, setBusyBatch] = useState(false);

  // Simulator state
  const [iterations, setIterations] = useState(10000);
  const [simKpi, setSimKpi] = useState<number>(85);
  const [simUseKpi, setSimUseKpi] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [simResult, setSimResult] = useState<SimulationResult | null>(null);

  const activeDrinks = useMemo(() => drinks.filter((d) => d && d.active), [drinks]);
  const filteredDrinks = useMemo(() => {
    const list = filterRarity === "all" ? drinks : drinks.filter((d) => d.rarity === filterRarity);
    return [...list].sort((a, b) => (b.probability ?? 0) - (a.probability ?? 0));
  }, [drinks, filterRarity]);

  const presets = useMemo(() => buildPresetProjections(drinks, config), [drinks, config]);
  const recentLogs = logs.slice(0, 6);

  const handleBulkAction = async (
    label: string,
    updates: Array<{ id: string; weight?: number; active?: boolean; rarity?: RouletteRarity }>
  ) => {
    if (!updates.length) return;
    setBusyBatch(true);
    const res = await onBatchUpdate(updates);
    setBusyBatch(false);
    if (res.success) {
      onNotify("success", "Calibración aplicada", label);
    } else {
      onNotify("error", "No se pudo aplicar", res.error ?? "Error desconocido");
    }
  };

  const handleRunSimulation = async () => {
    if (activeDrinks.length === 0) {
      onNotify("error", "Sin tragos activos", "Activa al menos un trago antes de simular.");
      return;
    }
    setSimulating(true);
    try {
      const res = await simulateRoulette(iterations, simUseKpi ? simKpi : null);
      setSimResult(res);
    } catch (err) {
      onNotify(
        "error",
        "Error en simulación",
        err instanceof Error ? err.message : "Intenta nuevamente"
      );
    } finally {
      setSimulating(false);
    }
  };

  const totalProbability = activeDrinks.reduce((sum, d) => sum + (d.probability ?? 0), 0);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
      {/* Main engine column */}
      <section className="xl:col-span-8 rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] p-4 sm:p-5 space-y-4 shadow-[var(--dash-shadow-card)]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[var(--dash-border)] pb-3.5">
          <div>
            <h2 className="text-sm font-semibold text-[var(--dash-text)]">
              Motor de probabilidades
            </h2>
            <p className="text-xs text-[var(--dash-text-muted)]">
              El peso base se guarda sin alteraciones; la probabilidad aplica multiplicadores de rareza y stock.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Herramientas de calibración"
            className="inline-flex p-1 rounded-[var(--dash-radius-control)] bg-[var(--dash-surface-subtle)] border border-[var(--dash-border)]"
          >
            {(
              [
                { id: "weights", label: "Pesos y rarezas", icon: Sliders },
                { id: "presets", label: "Presets", icon: Wand2 },
                { id: "simulator", label: "Simulador", icon: BarChart2 },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = subTab === id;
              return (
                <button
                  key={id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setSubTab(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                      : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
                  }`}
                >
                  <Icon size={13} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* SUB-TAB: WEIGHTS & RARITIES */}
        {subTab === "weights" && (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFilterRarity("all")}
                  className={`px-2.5 py-1 rounded-[6px] text-xs font-medium border transition-colors ${
                    filterRarity === "all"
                      ? "bg-[var(--dash-surface-elevated)] border-[var(--dash-border-strong)] text-[var(--dash-text)]"
                      : "border-[var(--dash-border)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                  }`}
                >
                  Todas ({drinks.length})
                </button>
                {RARITY_ORDER.map((r) => {
                  const meta = RARITY_META[r];
                  const count = drinks.filter((d) => d.rarity === r).length;
                  const active = filterRarity === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setFilterRarity(r)}
                      className={`px-2.5 py-1 rounded-[6px] text-xs font-medium border transition-colors ${
                        active
                          ? `${meta.bgClass} ${meta.borderClass} ${meta.textClass}`
                          : "border-[var(--dash-border)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                      }`}
                    >
                      {meta.label} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={busyBatch || drinks.length === 0}
                  onClick={() =>
                    handleBulkAction(
                      "Todos los tragos fueron activados.",
                      drinks.filter((d) => !d.active).map((d) => ({ id: d._id, active: true }))
                    )
                  }
                  className="px-2.5 py-1.5 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-elevated)] text-xs font-medium text-[var(--dash-text)] hover:border-[var(--dash-border-strong)] disabled:opacity-50"
                >
                  Activar todos
                </button>
                <button
                  type="button"
                  disabled={busyBatch || activeDrinks.length === 0}
                  onClick={() =>
                    handleBulkAction(
                      "Pesos base restablecidos a 10.",
                      activeDrinks.map((d) => ({ id: d._id, weight: 10 }))
                    )
                  }
                  className="px-2.5 py-1.5 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-elevated)] text-xs font-medium text-[var(--dash-text)] hover:border-[var(--dash-border-strong)] disabled:opacity-50"
                >
                  Resetear a 10
                </button>
                <button
                  type="button"
                  disabled={busyBatch || activeDrinks.length === 0}
                  onClick={() => {
                    const happy = presets.find((p) => p.id === "happy-hour");
                    if (happy) handleBulkAction("Auto-balance equitativo aplicado.", happy.updates);
                  }}
                  className="px-3 py-1.5 rounded-[var(--dash-radius-control)] bg-[var(--dash-gold-tint)] border border-[var(--dash-gold-border)] text-xs font-semibold text-[var(--dash-gold-text)] hover:brightness-110 disabled:opacity-50"
                >
                  Auto-balance
                </button>
              </div>
            </div>

            {filteredDrinks.length === 0 ? (
              <div className="rounded-[var(--dash-radius-control)] border border-dashed border-[var(--dash-border)] py-10 text-center text-xs text-[var(--dash-text-muted)]">
                No hay tragos en este filtro. Cambia de rareza o agrega tragos desde la pestaña Pool.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[540px] overflow-y-auto dash-scrollbar pr-1">
                {filteredDrinks.map((drink) => {
                  const product = getLinkedProduct(drink);
                  const mod = config.rarityModifiers[drink.rarity] ?? 1;
                  const canToggleOff = !drink.active || activeDrinks.length > 1;
                  return (
                    <div
                      key={drink._id}
                      className={`rounded-[var(--dash-radius-control)] border p-3.5 transition-colors ${
                        drink.active
                          ? "bg-[var(--dash-surface-subtle)] border-[var(--dash-border)]"
                          : "bg-[var(--dash-surface-subtle)]/50 border-[var(--dash-border)] opacity-65"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-2.5">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-[var(--dash-text)] capitalize truncate">
                              {drink.name}
                            </span>
                            <RarityBadge rarity={drink.rarity} size="sm" />
                            <span className="text-[11px] text-[var(--dash-text-muted)]">
                              {CATEGORY_LABELS[drink.category] ?? drink.category}
                            </span>
                          </div>
                          <p className="text-[11px] text-[var(--dash-text-muted)] mt-0.5 tabular-nums">
                            Mod. rareza x{mod}
                            {typeof drink.stockMultiplier === "number" && drink.stockMultiplier !== 1
                              ? ` · Stock x${drink.stockMultiplier.toFixed(2)}`
                              : ""}
                            {typeof product?.stock === "number" ? ` (${product.stock} disp.)` : ""}
                          </p>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-right">
                            <span className="text-base font-bold text-[var(--dash-gold-text)] tabular-nums">
                              {(drink.probability ?? 0).toFixed(1)}%
                            </span>
                            <span className="block text-[10px] text-[var(--dash-text-muted)]">
                              efectiva
                            </span>
                          </div>

                          <button
                            type="button"
                            role="switch"
                            aria-checked={drink.active}
                            aria-label={`${drink.active ? "Desactivar" : "Activar"} ${drink.name}`}
                            disabled={!canToggleOff}
                            onClick={() => onUpdate(drink._id, { active: !drink.active })}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dash-gold)] disabled:opacity-40 disabled:cursor-not-allowed ${
                              drink.active
                                ? "bg-[var(--dash-success)] border-[var(--dash-success)]"
                                : "bg-[var(--dash-surface-elevated)] border-[var(--dash-border-strong)]"
                            }`}
                          >
                            <span
                              className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                                drink.active ? "translate-x-6" : "translate-x-1"
                              }`}
                            />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center pt-2 border-t border-[var(--dash-border)]">
                        <div className="sm:col-span-8 flex items-center gap-3">
                          <label
                            htmlFor={`weight-${drink._id}`}
                            className="text-[11px] font-medium text-[var(--dash-text-muted)] whitespace-nowrap"
                          >
                            Peso base
                          </label>
                          <input
                            id={`weight-${drink._id}`}
                            type="range"
                            min={1}
                            max={100}
                            value={Math.min(100, Math.max(1, drink.weight))}
                            disabled={!drink.active}
                            onChange={(e) => onUpdate(drink._id, { weight: Number(e.target.value) })}
                            className="w-full accent-[#F0B429] cursor-pointer disabled:cursor-not-allowed"
                          />
                          <input
                            type="number"
                            min={1}
                            max={1000}
                            aria-label={`Peso numérico de ${drink.name}`}
                            value={drink.weight}
                            disabled={!drink.active}
                            onChange={(e) => {
                              const v = Math.max(1, Math.min(1000, Math.round(Number(e.target.value) || 1)));
                              onUpdate(drink._id, { weight: v });
                            }}
                            className="w-16 px-2 py-1 rounded-[6px] border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs font-semibold text-[var(--dash-text)] text-center tabular-nums"
                          />
                        </div>

                        <div className="sm:col-span-4 flex items-center justify-end gap-2">
                          <label htmlFor={`rarity-${drink._id}`} className="text-[11px] text-[var(--dash-text-muted)]">
                            Rareza
                          </label>
                          <select
                            id={`rarity-${drink._id}`}
                            value={drink.rarity}
                            onChange={(e) =>
                              onUpdate(drink._id, { rarity: e.target.value as RouletteRarity })
                            }
                            className="px-2.5 py-1 rounded-[6px] border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs font-medium text-[var(--dash-text)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dash-gold)]"
                          >
                            {RARITY_ORDER.map((r) => (
                              <option key={r} value={r}>
                                {RARITY_META[r].label} (x{config.rarityModifiers[r]})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-2 border-t border-[var(--dash-border)] flex items-center justify-between text-xs">
              <span className="text-[var(--dash-text-muted)]">Probabilidad acumulada activa</span>
              <span className="font-bold tabular-nums text-[var(--dash-success-text)]">
                {activeDrinks.length > 0 ? `${Math.min(100, totalProbability).toFixed(1)}%` : "0.0%"}
              </span>
            </div>
          </div>
        )}

        {/* SUB-TAB: SMART PRESETS (real projections + batch update) */}
        {subTab === "presets" && (
          <div className="space-y-3">
            {presets.map((preset) => (
              <div
                key={preset.id}
                className="rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-4 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--dash-text)]">{preset.title}</h3>
                    <p className="text-xs font-medium text-[var(--dash-gold-text)]">{preset.subtitle}</p>
                    <p className="text-xs text-[var(--dash-text-muted)] mt-1">{preset.description}</p>
                  </div>
                  <button
                    type="button"
                    disabled={busyBatch || activeDrinks.length === 0}
                    onClick={() => handleBulkAction(`Preset "${preset.title}" aplicado.`, preset.updates)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[var(--dash-radius-control)] bg-[var(--dash-gold)] text-[#09090B] text-xs font-semibold hover:brightness-105 disabled:opacity-50 shrink-0"
                  >
                    <Check size={14} aria-hidden="true" />
                    <span>Aplicar</span>
                  </button>
                </div>

                <div className="space-y-2 pt-2 border-t border-[var(--dash-border)]">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-[var(--dash-text-muted)] w-16 shrink-0">Actual</span>
                    <div className="flex-1">
                      <MiniDistributionBar drinks={activeDrinks} />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-[var(--dash-gold-text)] font-medium w-16 shrink-0">
                      Proyectada
                    </span>
                    <div className="flex-1">
                      <MiniDistributionBar drinks={preset.projectedDrinks} />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* SUB-TAB: MONTE CARLO SIMULATOR */}
        {subTab === "simulator" && (
          <div className="space-y-4">
            <div className="rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-4 grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div>
                <span className="text-xs font-medium text-[var(--dash-text-muted)] block mb-1.5">
                  Iteraciones
                </span>
                <div className="flex p-1 rounded-[var(--dash-radius-control)] bg-[var(--dash-surface)] border border-[var(--dash-border)]">
                  {[1000, 10000, 50000].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setIterations(num)}
                      className={`flex-1 py-1.5 rounded-[5px] text-xs font-medium tabular-nums ${
                        iterations === num
                          ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                          : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                      }`}
                    >
                      {num.toLocaleString("es-AR")}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--dash-text-muted)]">
                    <input
                      type="checkbox"
                      checked={simUseKpi}
                      onChange={(e) => setSimUseKpi(e.target.checked)}
                      className="accent-[#F0B429]"
                    />
                    Simular KPI
                  </label>
                  <span className="text-xs font-semibold tabular-nums text-[var(--dash-text)]">
                    {simUseKpi ? `${simKpi}%` : "Sin buff"}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={simKpi}
                  disabled={!simUseKpi}
                  onChange={(e) => setSimKpi(Number(e.target.value))}
                  className="w-full accent-[#F0B429] disabled:opacity-40"
                />
              </div>

              <button
                type="button"
                onClick={handleRunSimulation}
                disabled={simulating}
                className="min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[var(--dash-radius-control)] bg-[var(--dash-gold)] text-[#09090B] text-xs font-semibold hover:brightness-105 disabled:opacity-50"
              >
                {simulating ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" aria-hidden="true" />
                    <span>Simulando...</span>
                  </>
                ) : (
                  <>
                    <Play size={14} aria-hidden="true" />
                    <span>Ejecutar simulación</span>
                  </>
                )}
              </button>
            </div>

            {simResult ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3">
                    <span className="text-[11px] text-[var(--dash-text-muted)] block">Chi-cuadrado</span>
                    <span className="text-lg font-bold tabular-nums text-[var(--dash-text)]">
                      {simResult.audit.chiSquare}
                    </span>
                  </div>
                  <div className="rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3">
                    <span className="text-[11px] text-[var(--dash-text-muted)] block">Desviación media</span>
                    <span className="text-lg font-bold tabular-nums text-[var(--dash-text)]">
                      {simResult.audit.averageDeviation}%
                    </span>
                  </div>
                  <div className="rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3">
                    <span className="text-[11px] text-[var(--dash-text-muted)] block">Estabilidad</span>
                    <span
                      className={`text-sm font-semibold ${
                        simResult.audit.isStatisticallyStable
                          ? "text-[var(--dash-success-text)]"
                          : "text-[var(--dash-warning-text)]"
                      }`}
                    >
                      {simResult.audit.isStatisticallyStable ? "Estable" : "Revisar pesos"}
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-[var(--dash-radius-control)] border border-[var(--dash-border)]">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[var(--dash-surface-elevated)] text-[var(--dash-text-muted)] border-b border-[var(--dash-border)]">
                      <tr>
                        <th className="px-3 py-2 font-medium">Trago</th>
                        <th className="px-3 py-2 font-medium">Rareza</th>
                        <th className="px-3 py-2 font-medium text-right">Teórica</th>
                        <th className="px-3 py-2 font-medium text-right">Simulada</th>
                        <th className="px-3 py-2 font-medium text-right">Aciertos</th>
                        <th className="px-3 py-2 font-medium text-right">Desv.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--dash-border)]">
                      {simResult.items.map((item) => (
                        <tr key={item._id} className="hover:bg-[var(--dash-surface-hover)]">
                          <td className="px-3 py-2 font-medium text-[var(--dash-text)] capitalize">
                            {item.name}
                          </td>
                          <td className="px-3 py-2">
                            <RarityBadge rarity={item.rarity} size="sm" />
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums text-[var(--dash-text-secondary)]">
                            {item.theoreticalProbability}%
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums font-semibold text-[var(--dash-gold-text)]">
                            {item.simulatedProbability}%
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums text-[var(--dash-text)]">
                            {item.simulatedWins.toLocaleString("es-AR")}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums text-[var(--dash-text-muted)]">
                            {item.deviation}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="rounded-[var(--dash-radius-control)] border border-dashed border-[var(--dash-border)] py-12 text-center text-xs text-[var(--dash-text-muted)]">
                Configura las iteraciones y presiona Ejecutar simulación para comparar probabilidad teórica vs real.
              </div>
            )}
          </div>
        )}
      </section>

      {/* Right column: live donut + compact activity feed */}
      <div className="xl:col-span-4 space-y-4">
        <DistributionDonut drinks={drinks} />

        <section className="rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] p-4 shadow-[var(--dash-shadow-card)]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-[var(--dash-text)]">Eventos recientes</h3>
            <button
              type="button"
              onClick={() => onNavigateTab("audit")}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--dash-gold-text)] hover:underline"
            >
              <span>Ver auditoría</span>
              <ArrowRight size={12} aria-hidden="true" />
            </button>
          </div>

          {recentLogs.length === 0 ? (
            <p className="text-xs text-[var(--dash-text-muted)] py-4 text-center">
              Sin movimientos registrados todavía.
            </p>
          ) : (
            <ul className="space-y-2">
              {recentLogs.map((log) => (
                <li
                  key={log._id}
                  className="text-xs border-b border-[var(--dash-border)] pb-2 last:border-0 last:pb-0"
                >
                  <p className="text-[var(--dash-text)] leading-snug">{log.message}</p>
                  <span className="text-[11px] text-[var(--dash-text-muted)] tabular-nums">
                    {new Date(log.createdAt).toLocaleString("es-AR", {
                      day: "2-digit",
                      month: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
