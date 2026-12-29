import { useState } from "react";
import { Award, ChevronDown, ChevronUp, Printer, RotateCw, Wine, Sparkles } from "lucide-react";
import type { RouletteSpinResult, SpinPhase } from "../types/roulette";
import {
  CATEGORY_LABELS,
  formatCurrencyAR,
  getDrinkUnitCost,
  getDrinkUnitPrice,
  getLinkedProduct,
} from "../utils/rouletteMath";
import RarityBadge from "./RarityBadge";

interface WinnerCardProps {
  result: RouletteSpinResult | null;
  phase: SpinPhase;
  onSpin: () => void;
  hasActiveDrinks: boolean;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function printPOSReceipt(result: RouletteSpinResult) {
  const drink = result.result;
  const price = getDrinkUnitPrice(drink);

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const dateStr = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

  const ingredientsHTML =
    drink.recipe?.ingredients && drink.recipe.ingredients.length > 0
      ? `<ul style="list-style:none;padding:0;margin:8px 0 0 0;">
          ${drink.recipe.ingredients
            .map(
              (ing) =>
                `<li style="font-size:12px;margin:3px 0;">${escapeHtml(ing.name)}: ${ing.quantity} ${escapeHtml(ing.unit)}</li>`
            )
            .join("")}
         </ul>`
      : "<p style='font-size:12px;color:#666;'>Sin receta vinculada</p>";

  const priceHTML =
    price !== null
      ? `<p style="font-size:13px;margin:6px 0;"><strong>Precio POS:</strong> ${formatCurrencyAR(price)}</p>`
      : "";

  const receiptHTML = `
    <div id="pos-receipt" style="font-family:monospace;max-width:280px;padding:16px;background:#fff;color:#000;">
      <h2 style="text-align:center;font-size:15px;margin:0 0 8px 0;text-transform:uppercase;letter-spacing:0.5px;">
        Ruleta de tragos
      </h2>
      <hr style="border:1px dashed #000;margin:8px 0;"/>
      <p style="font-size:15px;font-weight:bold;margin:4px 0;text-transform:uppercase;">${escapeHtml(drink.name)}</p>
      <p style="font-size:12px;margin:2px 0;">Rareza: ${escapeHtml(drink.rarity)}</p>
      <p style="font-size:12px;margin:2px 0;">Categoría: ${escapeHtml(CATEGORY_LABELS[drink.category] ?? drink.category)}</p>
      ${priceHTML}
      <hr style="border:1px dashed #000;margin:8px 0;"/>
      <p style="font-size:12px;font-weight:bold;margin:4px 0;">Composición</p>
      ${ingredientsHTML}
      <hr style="border:1px dashed #000;margin:8px 0;"/>
      <p style="font-size:11px;color:#555;text-align:center;">${dateStr}</p>
    </div>
  `;

  const style = document.createElement("style");
  style.textContent = `@media print { body * { display: none !important; } #pos-receipt, #pos-receipt * { display: block !important; } #pos-receipt { position: fixed; top: 0; left: 0; } }`;

  const div = document.createElement("div");
  div.innerHTML = receiptHTML;

  document.head.appendChild(style);
  document.body.appendChild(div);
  window.print();
  setTimeout(() => {
    document.head.removeChild(style);
    document.body.removeChild(div);
  }, 150);
}

export default function WinnerCard({
  result,
  phase,
  onSpin,
  hasActiveDrinks,
}: WinnerCardProps) {
  const [showRecipe, setShowRecipe] = useState(true);

  const isRevealed = phase === "revealed";
  const spinning = phase !== "idle" && phase !== "revealed";
  const canSpin = !spinning && hasActiveDrinks;

  const drink = result?.result ?? null;
  const product = drink ? getLinkedProduct(drink) : null;
  const unitPrice = drink ? getDrinkUnitPrice(drink) : null;
  const unitCost = drink ? getDrinkUnitCost(drink) : null;
  const marginPct =
    unitPrice !== null && unitCost !== null && unitPrice > 0
      ? Math.round(((unitPrice - unitCost) / unitPrice) * 100)
      : null;

  return (
    <div className="rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] p-5 flex flex-col gap-4 shadow-[var(--dash-shadow-card)]">
      <div className="flex items-center justify-between border-b border-[var(--dash-border)] pb-3">
        <div className="flex items-center gap-2">
          <Award size={16} className="text-[var(--dash-gold)]" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-[var(--dash-text)]">
            Resultado del giro
          </h2>
        </div>
        {isRevealed && result?.meta.pityTriggered && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)] border border-[var(--dash-accent-border)]">
            <Sparkles size={11} aria-hidden="true" />
            Garantía Pity
          </span>
        )}
      </div>

      {isRevealed && drink ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3.5">
            {product?.image ? (
              <img
                src={product.image}
                alt={drink.name}
                width={72}
                height={72}
                className="w-[72px] h-[72px] rounded-[var(--dash-radius-control)] object-cover border border-[var(--dash-gold-border)] shrink-0"
              />
            ) : (
              <div
                className="w-[72px] h-[72px] rounded-[var(--dash-radius-control)] bg-[var(--dash-gold-tint)] border border-[var(--dash-gold-border)] flex items-center justify-center text-[var(--dash-gold-text)] shrink-0"
                aria-hidden="true"
              >
                <Wine size={28} />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <RarityBadge rarity={drink.rarity} size="sm" />
                <span className="text-[11px] text-[var(--dash-text-muted)]">
                  {CATEGORY_LABELS[drink.category] ?? drink.category}
                </span>
              </div>
              <h3 className="text-xl font-bold text-[var(--dash-text)] capitalize mt-1.5 leading-tight">
                {drink.name}
              </h3>
              {product?.description && (
                <p className="text-xs text-[var(--dash-text-muted)] mt-1 line-clamp-2">
                  {product.description}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-[var(--dash-radius-control)] bg-[var(--dash-surface-elevated)] border border-[var(--dash-border)] p-2.5">
              <span className="text-[11px] text-[var(--dash-text-muted)] block">Probabilidad</span>
              <span className="text-sm font-bold text-[var(--dash-gold-text)] tabular-nums">
                {(drink.probability ?? 0).toFixed(1)}%
              </span>
            </div>
            <div className="rounded-[var(--dash-radius-control)] bg-[var(--dash-surface-elevated)] border border-[var(--dash-border)] p-2.5">
              <span className="text-[11px] text-[var(--dash-text-muted)] block">Precio POS</span>
              <span className="text-sm font-bold text-[var(--dash-text)] tabular-nums">
                {formatCurrencyAR(unitPrice)}
              </span>
            </div>
            <div className="rounded-[var(--dash-radius-control)] bg-[var(--dash-surface-elevated)] border border-[var(--dash-border)] p-2.5">
              <span className="text-[11px] text-[var(--dash-text-muted)] block">Margen</span>
              <span className="text-sm font-bold text-[var(--dash-success-text)] tabular-nums">
                {marginPct !== null ? `${marginPct}%` : "Sin dato"}
              </span>
            </div>
          </div>

          {drink.recipe?.ingredients && drink.recipe.ingredients.length > 0 && (
            <div className="rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] overflow-hidden">
              <button
                type="button"
                onClick={() => setShowRecipe((v) => !v)}
                aria-expanded={showRecipe}
                className="w-full px-3 py-2 flex items-center justify-between text-xs font-medium text-[var(--dash-text)] hover:bg-[var(--dash-surface-hover)] transition-colors"
              >
                <span>Receta ({drink.recipe.ingredients.length} ingredientes)</span>
                {showRecipe ? (
                  <ChevronUp size={14} aria-hidden="true" />
                ) : (
                  <ChevronDown size={14} aria-hidden="true" />
                )}
              </button>
              {showRecipe && (
                <ul className="px-3 pb-2.5 pt-1 space-y-1 border-t border-[var(--dash-border)]">
                  {drink.recipe.ingredients.map((ing, i) => (
                    <li
                      key={i}
                      className="flex items-center justify-between text-xs text-[var(--dash-text-secondary)]"
                    >
                      <span className="truncate capitalize">{ing.name}</span>
                      <span className="text-[var(--dash-gold-text)] font-medium tabular-nums ml-2 shrink-0">
                        {ing.quantity} {ing.unit}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onSpin}
              disabled={!canSpin}
              className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[var(--dash-radius-control)] bg-[var(--dash-gold)] text-[#09090B] text-sm font-semibold hover:brightness-105 active:scale-[0.99] transition-all disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dash-gold)]"
            >
              <RotateCw size={15} aria-hidden="true" />
              <span>Girar de nuevo</span>
            </button>
            <button
              type="button"
              onClick={() => printPOSReceipt(result!)}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-elevated)] text-[var(--dash-text)] text-xs font-medium hover:border-[var(--dash-border-strong)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dash-gold)]"
            >
              <Printer size={14} aria-hidden="true" />
              <span>Imprimir</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-[var(--dash-radius-control)] border border-dashed border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] py-8 px-4 text-center">
            <Wine size={28} className="mx-auto text-[var(--dash-text-muted)] opacity-60" aria-hidden="true" />
            <p className="text-sm font-semibold text-[var(--dash-text)] mt-2.5">
              {spinning ? "Calculando resultado..." : "Lista para el próximo giro"}
            </p>
            <p className="text-xs text-[var(--dash-text-muted)] mt-1 max-w-[260px] mx-auto">
              {spinning
                ? "Aplicando pesos base, rareza y stock disponible en el servidor."
                : "Presiona el botón o el centro de la rueda para realizar el sorteo."}
            </p>
          </div>

          <button
            type="button"
            onClick={onSpin}
            disabled={!canSpin}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[var(--dash-radius-control)] bg-[var(--dash-gold)] text-[#09090B] text-sm font-semibold hover:brightness-105 active:scale-[0.99] transition-all disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dash-gold)]"
          >
            <RotateCw size={15} className={spinning ? "animate-spin" : ""} aria-hidden="true" />
            <span>{spinning ? "Girando..." : "Iniciar giro"}</span>
          </button>
        </div>
      )}
    </div>
  );
}
