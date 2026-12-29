import { CheckCircle2, ClipboardCheck, Layers, TrendingUp } from "lucide-react";

interface ProductsKpiStripProps {
  total: number;
  available: number;
  linkedRecipes: number;
  avgMargin: number | null;
  withPromo: number;
}

export default function ProductsKpiStrip({
  total,
  available,
  linkedRecipes,
  avgMargin,
  withPromo,
}: ProductsKpiStripProps) {
  const recipePct = total > 0 ? Math.round((linkedRecipes / total) * 100) : 0;
  const availablePct = total > 0 ? Math.round((available / total) * 100) : 0;

  const cards = [
    {
      label: "Integridad de receta",
      value: `${linkedRecipes}/${total}`,
      detail: `${recipePct}% vinculados a stock`,
      icon: ClipboardCheck,
      tone:
        recipePct >= 80
          ? "text-[var(--dash-success-text)]"
          : recipePct >= 40
            ? "text-[var(--dash-gold-text)]"
            : "text-[var(--dash-danger-text)]",
      iconBg: "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border-[var(--dash-gold-border)]",
    },
    {
      label: "Margen promedio real",
      value: avgMargin !== null ? `${avgMargin}%` : "Sin costos",
      detail: "Sobre precio vigente y costo cargado",
      icon: TrendingUp,
      tone:
        avgMargin !== null && avgMargin >= 60
          ? "text-[var(--dash-success-text)]"
          : avgMargin !== null && avgMargin >= 35
            ? "text-[var(--dash-gold-text)]"
            : "text-[var(--dash-text-muted)]",
      iconBg: "bg-[var(--dash-success-tint)] text-[var(--dash-success-text)] border-[var(--dash-success-border)]",
    },
    {
      label: "Activos en carta",
      value: `${total}`,
      detail: withPromo > 0 ? `${withPromo} con promo activa` : "Sin promos activas",
      icon: Layers,
      tone: "text-[var(--dash-text)]",
      iconBg: "bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)] border-[var(--dash-accent-border)]",
    },
    {
      label: "Disponibles ahora",
      value: `${available}`,
      detail: `${availablePct}% habilitados para venta`,
      icon: CheckCircle2,
      tone: "text-[var(--dash-success-text)]",
      iconBg: "bg-[var(--dash-surface-subtle)] text-[var(--dash-success-text)] border-[var(--dash-border)]",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="dash-panel p-4 flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="text-xs font-medium text-[var(--dash-text-muted)]">
                {card.label}
              </p>
              <p className={`mt-1 text-2xl font-bold dash-tabular ${card.tone}`}>
                {card.value}
              </p>
              <p className="text-[11px] text-[var(--dash-text-muted)] mt-0.5 truncate">
                {card.detail}
              </p>
            </div>
            <div
              className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${card.iconBg}`}
            >
              <Icon size={18} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
