import { useEffect, useState, useCallback } from "react";
import { RefreshCw, Save, ShieldCheck, Settings2, Trophy, AlertCircle, CheckCircle2 } from "lucide-react";
import {
  getAllUserRouletteStats,
  updateRouletteConfig,
  rouletteSocket,
  type EmployeeRouletteStats,
} from "../services/rouletteService";
import type { RouletteConfig } from "../types/roulette";
import { RARITY_META, RARITY_ORDER } from "../utils/rouletteMath";

interface PityVaultProps {
  config: RouletteConfig;
  onConfigSaved: (next: RouletteConfig) => void;
}

export default function PityVault({ config, onConfigSaved }: PityVaultProps) {
  const [tab, setTab] = useState<"tracker" | "rules">("tracker");
  const [employees, setEmployees] = useState<EmployeeRouletteStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<RouletteConfig>(config);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    setDraft(config);
  }, [config]);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAllUserRouletteStats();
      setEmployees(data);
    } catch {
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
    const offSpin = rouletteSocket.onSpin(fetchEmployees);
    return () => offSpin();
  }, [fetchEmployees]);

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const saved = await updateRouletteConfig(draft);
      onConfigSaved(saved);
      setFeedback({ type: "success", text: "Reglas guardadas en MongoDB y sincronizadas." });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "No se pudieron guardar las reglas.",
      });
    } finally {
      setSaving(false);
    }
  };

  const rareThreshold = config.pityThresholds.RARE || 10;
  const epicThreshold = config.pityThresholds.EPIC || 25;
  const legendThreshold = config.pityThresholds.LEGENDARY || 50;

  return (
    <section className="rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] p-4 sm:p-5 space-y-4 shadow-[var(--dash-shadow-card)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--dash-border)] pb-3">
        <div className="flex items-center gap-2">
          <ShieldCheck size={16} className="text-[var(--dash-gold)]" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-semibold text-[var(--dash-text)]">Pity Vault y reglas</h3>
            <p className="text-xs text-[var(--dash-text-muted)]">
              Garantías de racha por usuario y multiplicadores de rareza persistidos.
            </p>
          </div>
        </div>

        <div className="inline-flex p-1 rounded-[var(--dash-radius-control)] bg-[var(--dash-surface-subtle)] border border-[var(--dash-border)]">
          <button
            type="button"
            onClick={() => setTab("tracker")}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-[6px] text-xs font-medium ${
              tab === "tracker"
                ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
            }`}
          >
            <Trophy size={12} aria-hidden="true" />
            <span>Rachas</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("rules")}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-[6px] text-xs font-medium ${
              tab === "rules"
                ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
            }`}
          >
            <Settings2 size={12} aria-hidden="true" />
            <span>Reglas</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 px-3 py-2 rounded-[var(--dash-radius-control)] border text-xs font-medium ${
            feedback.type === "success"
              ? "bg-[var(--dash-success-tint)] border-[var(--dash-success-border)] text-[var(--dash-success-text)]"
              : "bg-[var(--dash-danger-tint)] border-[var(--dash-danger-border)] text-[var(--dash-danger-text)]"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 size={14} aria-hidden="true" />
          ) : (
            <AlertCircle size={14} aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {tab === "tracker" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--dash-text-muted)] tabular-nums">
              Personal activo: {employees.length}
            </span>
            <button
              type="button"
              onClick={fetchEmployees}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] border border-[var(--dash-border)] bg-[var(--dash-surface-elevated)] text-xs font-medium text-[var(--dash-text)] hover:border-[var(--dash-border-strong)]"
            >
              <RefreshCw size={12} className={loading ? "animate-spin" : ""} aria-hidden="true" />
              <span>Actualizar</span>
            </button>
          </div>

          {loading && employees.length === 0 ? (
            <p className="text-xs text-[var(--dash-text-muted)] py-8 text-center">Cargando rachas...</p>
          ) : employees.length === 0 ? (
            <p className="text-xs text-[var(--dash-text-muted)] py-8 text-center border border-dashed border-[var(--dash-border)] rounded-[var(--dash-radius-control)]">
              Sin empleados activos registrados.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto dash-scrollbar pr-1">
              {employees.map(({ user, stats }) => (
                <div
                  key={user.id}
                  className="rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--dash-text)] truncate">
                        {user.name}
                      </p>
                      <p className="text-[11px] text-[var(--dash-text-muted)] capitalize">
                        {user.role} · {stats.totalSpins} giros
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      {typeof user.kpiScore === "number" ? (
                        <>
                          <span className="text-xs font-semibold tabular-nums text-[var(--dash-gold-text)]">
                            KPI {user.kpiScore}%
                          </span>
                          {user.hasLuckBuff && (
                            <span className="block text-[10px] font-medium text-[var(--dash-success-text)] tabular-nums">
                              Buff x{user.luckMultiplier}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-[11px] text-[var(--dash-text-muted)]">Sin evaluar</span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-[var(--dash-border)]">
                    <PityBar label="Raro" value={stats.spinsSinceRare} max={rareThreshold} color={RARITY_META.RARE.hex} />
                    <PityBar label="Épico" value={stats.spinsSinceEpic} max={epicThreshold} color={RARITY_META.EPIC.hex} />
                    <PityBar label="Legendario" value={stats.spinsSinceLegendary} max={legendThreshold} color={RARITY_META.LEGENDARY.hex} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "rules" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3.5 space-y-2.5">
              <h4 className="text-xs font-semibold text-[var(--dash-text)] border-b border-[var(--dash-border)] pb-2">
                Umbrales de garantía (giros)
              </h4>
              {(["RARE", "EPIC", "LEGENDARY"] as const).map((r) => (
                <div key={r} className="flex items-center justify-between gap-2 text-xs">
                  <label htmlFor={`pity-${r}`} className="text-[var(--dash-text-secondary)]">
                    {RARITY_META[r].label}
                  </label>
                  <input
                    id={`pity-${r}`}
                    type="number"
                    min={1}
                    max={1000}
                    value={draft.pityThresholds[r]}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        pityThresholds: {
                          ...draft.pityThresholds,
                          [r]: Math.max(1, Math.round(Number(e.target.value) || 1)),
                        },
                      })
                    }
                    className="w-20 px-2 py-1 rounded-[6px] border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs font-semibold text-center tabular-nums text-[var(--dash-text)]"
                  />
                </div>
              ))}
              <div className="flex items-center justify-between gap-2 text-xs pt-2 border-t border-[var(--dash-border)]">
                <label htmlFor="pity-boost" className="text-[var(--dash-text-secondary)]">
                  Multiplicador boost
                </label>
                <input
                  id="pity-boost"
                  type="number"
                  min={1}
                  max={500}
                  step="0.5"
                  value={draft.pityBoostMultiplier}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      pityBoostMultiplier: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="w-20 px-2 py-1 rounded-[6px] border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs font-semibold text-center tabular-nums text-[var(--dash-text)]"
                />
              </div>
            </div>

            <div className="rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3.5 space-y-2.5">
              <h4 className="text-xs font-semibold text-[var(--dash-text)] border-b border-[var(--dash-border)] pb-2">
                Multiplicadores de rareza
              </h4>
              {RARITY_ORDER.map((r) => (
                <div key={r} className="flex items-center justify-between gap-2 text-xs">
                  <label htmlFor={`mod-${r}`} className="text-[var(--dash-text-secondary)]">
                    {RARITY_META[r].label}
                  </label>
                  <input
                    id={`mod-${r}`}
                    type="number"
                    min={0.01}
                    max={10}
                    step="0.05"
                    value={draft.rarityModifiers[r]}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        rarityModifiers: {
                          ...draft.rarityModifiers,
                          [r]: Math.max(0.01, Number(e.target.value) || 0.01),
                        },
                      })
                    }
                    className="w-20 px-2 py-1 rounded-[6px] border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs font-semibold text-center tabular-nums text-[var(--dash-text)]"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--dash-radius-control)] bg-[var(--dash-gold)] text-[#09090B] text-xs font-semibold hover:brightness-105 disabled:opacity-50"
            >
              <Save size={14} aria-hidden="true" />
              <span>{saving ? "Guardando..." : "Guardar reglas"}</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function PityBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[10px] tabular-nums">
        <span className="text-[var(--dash-text-secondary)] font-medium">{label}</span>
        <span className="text-[var(--dash-text-muted)]">
          {value}/{max}
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-[var(--dash-surface)] border border-[var(--dash-border)] overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
