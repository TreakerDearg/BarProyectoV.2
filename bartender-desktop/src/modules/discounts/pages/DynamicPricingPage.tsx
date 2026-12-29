import { useState, useEffect, useCallback, useRef } from "react";
import {
  Zap,
  TrendingUp,
  Info,
  Package,
  RefreshCw,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { pricingService } from "../services/pricingService";
import { getProducts } from "../../products/services/productService";
import { formatCurrency, formatNaturalTitle } from "../utils/discountFormatters";
import { useSalonUiStore } from "../../../store/salonUiStore";
import { socketService } from "../../../services/socket";
import type { Product } from "../../../types/product";

function getMultiplierMeta(m: number) {
  if (m >= 2.0) {
    return {
      label: "Tarifa máxima",
      badgeClass:
        "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]",
      accentColor: "var(--dash-danger)",
    };
  }
  if (m >= 1.2) {
    return {
      label: "Demanda alta",
      badgeClass:
        "border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)]",
      accentColor: "var(--dash-warning)",
    };
  }
  if (m < 0.85) {
    return {
      label: "Hora valle",
      badgeClass:
        "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]",
      accentColor: "var(--dash-accent)",
    };
  }
  return {
    label: "Precio estándar",
    badgeClass:
      "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]",
    accentColor: "var(--dash-success)",
  };
}

export default function DynamicPricingPage() {
  const { mode: salonMode } = useSalonUiStore();
  const [multiplier, setMultiplier] = useState(1.0);
  const [autoPromotionsEnabled, setAutoPromotionsEnabled] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingMultiplier, setSavingMultiplier] = useState(false);
  const [savingAutoPromo, setSavingAutoPromo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [mult, autoEnabled, prods] = await Promise.all([
        pricingService.getGlobalMultiplier(),
        pricingService.getAutoPromotionsStatus().catch(() => true),
        getProducts(),
      ]);
      setMultiplier(Number(mult || 1.0));
      setAutoPromotionsEnabled(Boolean(autoEnabled));
      setProducts((prods || []).slice(0, 10));
    } catch {
      setError("No se pudieron cargar las reglas de precios dinámicos.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const socket = socketService.connect();
    const onMult = (payload: { multiplier?: number }) => {
      if (typeof payload?.multiplier === "number") {
        setMultiplier(payload.multiplier);
      }
    };
    const onAuto = (payload: { isAutoPromotionsEnabled?: boolean }) => {
      if (typeof payload?.isAutoPromotionsEnabled === "boolean") {
        setAutoPromotionsEnabled(payload.isAutoPromotionsEnabled);
      }
    };
    socket?.on("pricing:multiplier_updated", onMult);
    socket?.on("pricing:auto_promotions_updated", onAuto);
    return () => {
      socket?.off("pricing:multiplier_updated", onMult);
      socket?.off("pricing:auto_promotions_updated", onAuto);
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [load]);

  const handleMultiplierChange = (val: number) => {
    const clean = Math.round(val * 100) / 100;
    setMultiplier(clean);
    setError(null);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setSavingMultiplier(true);
      try {
        await pricingService.updateGlobalMultiplier(clean);
        const refreshed = await getProducts();
        setProducts((refreshed || []).slice(0, 10));
      } catch {
        setError("No se pudo guardar el multiplicador.");
      } finally {
        setSavingMultiplier(false);
      }
    }, 350);
  };

  const handleToggleAutoPromotions = async () => {
    const next = !autoPromotionsEnabled;
    setAutoPromotionsEnabled(next);
    setSavingAutoPromo(true);
    setError(null);
    try {
      const confirmed = await pricingService.toggleAutoPromotionsStatus(next);
      setAutoPromotionsEnabled(Boolean(confirmed));
      const refreshed = await getProducts();
      setProducts((refreshed || []).slice(0, 10));
    } catch {
      setAutoPromotionsEnabled(!next);
      setError("No se pudo actualizar el estado de promociones automáticas.");
    } finally {
      setSavingAutoPromo(false);
    }
  };

  const meta = getMultiplierMeta(multiplier);
  const deltaPct = Math.round((multiplier - 1) * 1000) / 10;

  const avgOriginal = products.length
    ? products.reduce((s, p) => s + Number(p.price || 0), 0) / products.length
    : 0;
  const avgMultiplier = avgOriginal * multiplier;
  const avgFinal = products.length
    ? products.reduce(
        (s, p) => s + Number(p.dynamicPrice ?? (p.price || 0) * multiplier),
        0
      ) / products.length
    : 0;
  const totalImpact = products.reduce(
    (s, p) => s + (Number(p.price || 0) * multiplier - Number(p.price || 0)),
    0
  );

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 h-72 rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface)] animate-pulse" />
        <div className="lg:col-span-4 h-72 rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface)] animate-pulse" />
        <div className="lg:col-span-4 h-72 rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface)] animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-xs font-medium text-[var(--dash-danger-text)]"
        >
          <AlertCircle size={14} />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Columna 1: Control de multiplicador y motor automático */}
        <div className="lg:col-span-4 space-y-4">
          <section className="dash-panel p-5 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] flex items-center justify-center">
                  <Zap size={15} />
                </div>
                <span className="text-sm font-semibold text-[var(--dash-text)]">
                  Multiplicador global
                </span>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${meta.badgeClass}`}
              >
                {meta.label}
              </span>
            </div>

            <div className="py-2 text-center">
              <div className="inline-flex items-baseline">
                <span className="text-5xl font-bold tracking-tight text-[var(--dash-text)] dash-tabular">
                  {multiplier.toFixed(2)}
                </span>
                <span
                  className="text-2xl font-bold ml-1"
                  style={{ color: meta.accentColor }}
                >
                  x
                </span>
              </div>
              <p className="text-xs text-[var(--dash-text-muted)] mt-1 dash-tabular">
                {savingMultiplier
                  ? "Sincronizando con carta y app..."
                  : deltaPct === 0
                    ? "Sin recargo ni rebaja global"
                    : deltaPct > 0
                      ? `+${deltaPct}% sobre el precio base`
                      : `${deltaPct}% sobre el precio base`}
              </p>
            </div>

            <div className="space-y-2">
              <input
                type="range"
                min="0.5"
                max="3"
                step="0.05"
                value={multiplier}
                aria-label="Ajustar multiplicador global"
                onChange={(e) => handleMultiplierChange(parseFloat(e.target.value))}
                className="w-full h-2 rounded-full cursor-pointer accent-[var(--dash-gold)]"
              />
              <div className="flex justify-between text-[11px] text-[var(--dash-text-muted)] dash-tabular">
                <span>0.5x</span>
                <span>1.0x</span>
                <span>1.5x</span>
                <span>2.0x</span>
                <span>3.0x</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {[0.8, 1.0, 1.2, 1.35, 1.5, 2.0].map((p) => {
                const active = Math.abs(multiplier - p) < 0.02;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handleMultiplierChange(p)}
                    className={`py-2 rounded-xl text-xs font-semibold border transition-colors dash-tabular ${
                      active
                        ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                        : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
                    }`}
                  >
                    {p}x
                  </button>
                );
              })}
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 text-[11px] text-[var(--dash-text-muted)] leading-relaxed">
              <Info size={13} className="shrink-0 mt-0.5" />
              <span>
                Impacta en tiempo real sobre productos de Carta Web, App Móvil y nuevas comandas de salón.
              </span>
            </div>
          </section>

          {/* Interruptor Motor Automático de Promociones */}
          <section className="dash-panel p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--dash-text)]">
                <Sparkles size={14} className="text-[var(--dash-gold-text)]" />
                Promociones automáticas
              </p>
              <p className="text-[11px] text-[var(--dash-text-muted)] mt-0.5">
                {autoPromotionsEnabled
                  ? "Activas en carta digital y comandas"
                  : "Pausadas temporalmente a nivel sistema"}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoPromotionsEnabled}
              disabled={savingAutoPromo}
              onClick={handleToggleAutoPromotions}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors ${
                autoPromotionsEnabled
                  ? "border-[var(--dash-success-border)] bg-[var(--dash-success)]"
                  : "border-[var(--dash-border-strong)] bg-[var(--dash-surface-subtle)]"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                  autoPromotionsEnabled ? "translate-x-5" : "translate-x-0.5"
                } mt-[1px]`}
              />
            </button>
          </section>
        </div>

        {/* Columna 2: Resumen e impacto */}
        <div className="lg:col-span-4 space-y-4">
          <div className="grid grid-cols-1 gap-3">
            <section className="dash-panel p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-[var(--dash-text-muted)]">
                <span>Precio promedio con multiplicador</span>
                <TrendingUp size={15} className="text-[var(--dash-gold-text)]" />
              </div>
              <p className="text-2xl font-bold text-[var(--dash-text)] dash-tabular">
                {formatCurrency(avgMultiplier)}
              </p>
              <p className="text-[11px] text-[var(--dash-text-muted)] dash-tabular">
                Base promedio: {formatCurrency(avgOriginal)} · Neto con promos:{" "}
                <strong className="text-[var(--dash-success-text)]">
                  {formatCurrency(avgFinal)}
                </strong>
              </p>
            </section>

            <section className="dash-panel p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-[var(--dash-text-muted)]">
                <span>Variación acumulada en muestra</span>
                <Package size={15} className="text-[var(--dash-text-muted)]" />
              </div>
              <p
                className="text-2xl font-bold dash-tabular"
                style={{ color: meta.accentColor }}
              >
                {totalImpact >= 0 ? "+" : ""}
                {formatCurrency(totalImpact)}
              </p>
              <p className="text-[11px] text-[var(--dash-text-muted)] dash-tabular">
                Calculado sobre {products.length} productos activos del catálogo
              </p>
            </section>

            {salonMode === "metricas" && (
              <section className="dash-panel p-4 space-y-2.5">
                <p className="text-xs font-semibold text-[var(--dash-text)]">
                  Regla vigente aplicada
                </p>
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--dash-text-muted)]">Paso 1 · Base × Multiplicador</span>
                    <span className="font-semibold text-[var(--dash-text)] dash-tabular">
                      {multiplier.toFixed(2)}x
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--dash-text-muted)]">Paso 2 · Mejor promo vigente</span>
                    <span
                      className={`font-semibold ${
                        autoPromotionsEnabled
                          ? "text-[var(--dash-success-text)]"
                          : "text-[var(--dash-text-muted)]"
                      }`}
                    >
                      {autoPromotionsEnabled ? "Habilitada" : "Pausada"}
                    </span>
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>

        {/* Columna 3: Impacto por producto */}
        <section className="lg:col-span-4 dash-panel p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[var(--dash-text)]">
                Impacto por producto
              </h2>
              <p className="text-[11px] text-[var(--dash-text-muted)]">
                Precio base vs. precio final publicado
              </p>
            </div>
            <button
              type="button"
              onClick={load}
              aria-label="Recalcular muestra"
              className="p-1.5 rounded-lg border border-[var(--dash-border)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
            >
              <RefreshCw size={13} />
            </button>
          </div>

          <div className="space-y-2 max-h-[420px] overflow-y-auto dash-scrollbar pr-0.5">
            {products.map((p) => {
              const base = Number(p.price || 0);
              const multPrice = Math.round(base * multiplier * 100) / 100;
              const finalPrice = Number(p.dynamicPrice ?? multPrice);
              const diff = finalPrice - base;
              const promo = (p as Product & { activePromotion?: { name?: string } | null })
                .activePromotion;

              return (
                <div
                  key={p._id}
                  className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-3 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[var(--dash-text)] truncate">
                      {formatNaturalTitle(p.name)}
                    </p>
                    <p className="text-[11px] text-[var(--dash-text-muted)] dash-tabular truncate">
                      Base {formatCurrency(base)}
                      {promo?.name ? ` · ${promo.name}` : ""}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-[var(--dash-text)] dash-tabular">
                      {formatCurrency(finalPrice)}
                    </p>
                    <p
                      className={`text-[10px] font-semibold dash-tabular ${
                        diff < 0
                          ? "text-[var(--dash-success-text)]"
                          : diff > 0
                            ? "text-[var(--dash-warning-text)]"
                            : "text-[var(--dash-text-muted)]"
                      }`}
                    >
                      {diff === 0
                        ? "Sin cambios"
                        : `${diff > 0 ? "+" : ""}${formatCurrency(diff)}`}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
