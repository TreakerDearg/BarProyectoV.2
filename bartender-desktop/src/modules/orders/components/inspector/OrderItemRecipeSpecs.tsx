import { ExternalLink, Flame, GlassWater, Snowflake, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { Recipe } from "../../../recipes/types/recipe";

interface OrderItemRecipeSpecsProps {
  recipe: Recipe;
}

function getRefName(value: unknown): string {
  if (!value) return "";
  if (typeof value === "object" && "name" in value && typeof (value as { name?: unknown }).name === "string") {
    return (value as { name: string }).name;
  }
  return "";
}

export default function OrderItemRecipeSpecs({ recipe }: OrderItemRecipeSpecsProps) {
  const navigate = useNavigate();

  const glassware = getRefName(recipe.specifications?.glassware);
  const ice = getRefName(recipe.specifications?.ice);
  const decorations = (recipe.specifications?.decorations || [])
    .map(getRefName)
    .filter(Boolean)
    .join(", ");
  const techniqueName = getRefName(recipe.technique) || recipe.method || "";

  const specs = [
    { label: "Cristalería", value: glassware, icon: GlassWater },
    { label: "Hielo", value: ice, icon: Snowflake },
    { label: "Decoración", value: decorations, icon: Sparkles },
    { label: "Técnica", value: techniqueName, icon: Flame },
  ].filter((s) => Boolean(s.value));

  const steps = Array.isArray(recipe.steps)
    ? [...recipe.steps].sort((a, b) => (a.stepNumber || 0) - (b.stepNumber || 0))
    : [];

  return (
    <div className="space-y-4 border-b border-[var(--dash-border)] pb-4">
      {/* Especificaciones de servicio */}
      {specs.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-[var(--dash-text-secondary)]">
            Especificaciones de servicio
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {specs.map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-3 py-2"
              >
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--dash-text-muted)]">
                  <Icon className="h-3 w-3 text-[var(--dash-gold)] shrink-0" />
                  <span>{label}</span>
                </div>
                <p className="mt-1 text-xs font-semibold text-[var(--dash-text)] leading-snug">
                  {value}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pasos de preparación */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-[var(--dash-text-secondary)]">
            Pasos de elaboración
          </h3>
          {recipe._id && (
            <button
              type="button"
              onClick={() => navigate(`/recipes/${recipe._id}`)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--dash-accent-text)] hover:underline"
            >
              <span>Ver ficha</span>
              <ExternalLink className="h-3 w-3" />
            </button>
          )}
        </div>

        {steps.length === 0 ? (
          <p className="text-xs text-[var(--dash-text-muted)]">
            {recipe.method
              ? `Método indicado: ${recipe.method}`
              : "Sin pasos detallados registrados en esta ficha."}
          </p>
        ) : (
          <ol className="space-y-2">
            {steps.map((step, idx) => (
              <li
                key={`${step.stepNumber}-${idx}`}
                className="flex items-start gap-2.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-3 py-2"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[var(--dash-accent-tint)] text-[11px] font-bold text-[var(--dash-accent-text)] dash-tabular">
                  {step.stepNumber || idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-[var(--dash-text-secondary)] leading-relaxed">
                    {step.instruction}
                  </p>
                  {(step.time || step.temperature) && (
                    <p className="mt-1 text-[11px] text-[var(--dash-text-muted)] dash-tabular">
                      {step.time ? `${step.time}s` : ""}
                      {step.time && step.temperature ? " · " : ""}
                      {step.temperature || ""}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
