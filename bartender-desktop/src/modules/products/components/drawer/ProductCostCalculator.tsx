import { useState } from "react";
import { AlertCircle, Calculator, CheckCircle2, ClipboardList } from "lucide-react";
import type { Product } from "../../../types/product";
import {
  computeProductMargin,
  formatProductPrice,
  getEffectivePrice,
  getMarginToneClass,
  getRecipeIntegrityStatus,
} from "../../utils/productFormatters";

interface ProductCostCalculatorProps {
  product: Product;
}

export default function ProductCostCalculator({
  product,
}: ProductCostCalculatorProps) {
  const effectivePrice = getEffectivePrice(product);
  const [simulatedPrice, setSimulatedPrice] = useState<string>(
    String(Math.round(effectivePrice || product.price || 0))
  );

  const cost = Number(product.cost || 0);
  const currentMargin = computeProductMargin(effectivePrice, cost);
  const baseMargin = computeProductMargin(product.price, cost);
  const recipe = getRecipeIntegrityStatus(product);
  const ingredients = product.recipe?.ingredients ?? [];

  const parsedSimPrice = Number(simulatedPrice);
  const validSimPrice = Number.isFinite(parsedSimPrice) && parsedSimPrice > 0;
  const simProfit = validSimPrice ? parsedSimPrice - cost : 0;
  const simMargin = validSimPrice ? computeProductMargin(parsedSimPrice, cost) : null;

  return (
    <div className="space-y-4">
      {/* Estado de receta */}
      <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ClipboardList size={15} className="text-[var(--dash-gold-text)]" />
            <h3 className="text-xs font-semibold text-[var(--dash-text)]">
              Ingredientes de la receta
            </h3>
          </div>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${
              recipe.linked
                ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                : "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-muted)]"
            }`}
          >
            {recipe.linked ? (
              <CheckCircle2 size={11} />
            ) : (
              <AlertCircle size={11} />
            )}
            {recipe.label}
          </span>
        </div>

        {ingredients.length > 0 ? (
          <div className="divide-y divide-[var(--dash-border)] rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] overflow-hidden">
            {ingredients.map((ing, idx) => (
              <div
                key={`${ing.name}-${idx}`}
                className="flex items-center justify-between px-3 py-2 text-xs"
              >
                <span className="font-medium text-[var(--dash-text)]">
                  {ing.name}
                </span>
                <span className="text-[var(--dash-text-muted)] dash-tabular">
                  {ing.quantity} {ing.unit}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[var(--dash-text-muted)] leading-relaxed">
            {recipe.linked
              ? "Este producto tiene una receta vinculada. Puedes revisar sus insumos desde Recetario."
              : "Todavía no tiene receta asociada. Vincúlala desde Recetario para descontar stock automáticamente en cada venta."}
          </p>
        )}
      </div>

      {/* Comparativa actual */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3">
          <p className="text-[11px] text-[var(--dash-text-muted)]">Costo cargado</p>
          <p className="text-sm font-bold text-[var(--dash-text)] dash-tabular mt-0.5">
            {cost > 0 ? formatProductPrice(cost) : "Sin cargar"}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3">
          <p className="text-[11px] text-[var(--dash-text-muted)]">Margen base</p>
          <p className={`text-sm font-bold dash-tabular mt-0.5 ${getMarginToneClass(baseMargin)}`}>
            {baseMargin !== null ? `${baseMargin}%` : "N/A"}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3">
          <p className="text-[11px] text-[var(--dash-text-muted)]">Margen vigente</p>
          <p className={`text-sm font-bold dash-tabular mt-0.5 ${getMarginToneClass(currentMargin)}`}>
            {currentMargin !== null ? `${currentMargin}%` : "N/A"}
          </p>
        </div>
      </div>

      {/* Simulador de precio y margen */}
      <div className="rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Calculator size={15} className="text-[var(--dash-gold-text)]" />
          <h3 className="text-xs font-semibold text-[var(--dash-gold-text)]">
            Simulador de rentabilidad
          </h3>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="sim-price-input"
            className="text-[11px] font-medium text-[var(--dash-text-secondary)] block"
          >
            Precio de venta propuesto ($)
          </label>
          <input
            id="sim-price-input"
            type="number"
            min={0}
            step={50}
            value={simulatedPrice}
            onChange={(e) => setSimulatedPrice(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-sm font-semibold text-[var(--dash-text)] dash-tabular focus:outline-none focus:border-[var(--dash-gold-border)]"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <div className="rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] p-2.5">
            <p className="text-[10px] text-[var(--dash-text-muted)]">
              Ganancia neta / unidad
            </p>
            <p
              className={`text-sm font-bold dash-tabular mt-0.5 ${
                simProfit >= 0
                  ? "text-[var(--dash-success-text)]"
                  : "text-[var(--dash-danger-text)]"
              }`}
            >
              {validSimPrice ? formatProductPrice(simProfit) : "$0"}
            </p>
          </div>
          <div className="rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] p-2.5">
            <p className="text-[10px] text-[var(--dash-text-muted)]">
              Margen proyectado
            </p>
            <p className={`text-sm font-bold dash-tabular mt-0.5 ${getMarginToneClass(simMargin)}`}>
              {simMargin !== null ? `${simMargin}%` : "Sin costo"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
