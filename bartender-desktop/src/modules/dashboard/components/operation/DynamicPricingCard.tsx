import { ArrowRight } from "lucide-react";
import { useDynamicPricing } from "../../hooks/useDynamicPricing";

interface DynamicPricingCardProps {
  onNavigate: (path: string) => void;
}

export default function DynamicPricingCard({ onNavigate }: DynamicPricingCardProps) {
  const { multiplier, loading, error } = useDynamicPricing(true);

  if (loading) {
    return <div className="dash-panel p-5 h-[132px] animate-pulse bg-[#191715]" />;
  }

  if (error) {
    return null;
  }

  const isHigh = multiplier > 1.05;
  const isLow = multiplier < 0.95;
  const pctDiff = Math.round((multiplier - 1) * 100);

  const badge = isHigh
    ? { label: `Recargo +${pctDiff}%`, cls: "bg-[#D9534F]/14 text-[#EA7A77] border-[#D9534F]/30" }
    : isLow
      ? { label: `Descuento ${pctDiff}%`, cls: "bg-[#5A92B8]/14 text-[#7EB3D6] border-[#5A92B8]/30" }
      : { label: "Tarifa base", cls: "bg-[#4A9D6B]/14 text-[#6BC08D] border-[#4A9D6B]/30" };

  const explanation = isHigh
    ? "Multiplicador elevado activo sobre los precios de carta."
    : isLow
      ? "Tarifa promocional reducida activa para incentivar consumo."
      : "Los precios de carta operan sin ajuste dinámico.";

  return (
    <section className="dash-panel p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-bold text-[#F4EFEA]">Precios dinámicos</h3>
        <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-md border ${badge.cls}`}>
          {badge.label}
        </span>
      </div>

      <div className="flex items-baseline justify-between gap-2">
        <p className="text-3xl font-bold text-[#F4EFEA] dash-tabular">
          {multiplier.toFixed(2)}x
        </p>
        <button
          type="button"
          onClick={() => onNavigate("/discounts/dynamic")}
          className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1.5 rounded-md text-xs font-semibold text-[#E59D42] hover:bg-[#221F1C] transition-colors"
        >
          <span>Ajustar tarifa</span>
          <ArrowRight size={13} aria-hidden="true" />
        </button>
      </div>

      <p className="text-xs text-[#91887E] leading-relaxed">{explanation}</p>
    </section>
  );
}
