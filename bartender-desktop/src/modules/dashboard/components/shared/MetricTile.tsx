import type { ReactNode } from "react";
import TrendBadge from "./TrendBadge";

export interface MetricTileProps {
  label: string;
  value: string;
  context: string;
  tone?: "neutral" | "accent" | "gold" | "success" | "warning" | "danger";
  trend?: number | null;
  trendLabel?: string;
  icon?: ReactNode;
}

const VALUE_TONE_CLASS: Record<NonNullable<MetricTileProps["tone"]>, string> = {
  neutral: "text-[var(--dash-text)]",
  accent: "text-[var(--dash-accent-text)]",
  gold: "text-[var(--dash-gold-text)]",
  success: "text-[var(--dash-success-text)]",
  warning: "text-[var(--dash-warning-text)]",
  danger: "text-[var(--dash-danger-text)]",
};

export function MetricTile({
  label,
  value,
  context,
  tone = "neutral",
  trend,
  trendLabel,
  icon,
}: MetricTileProps) {
  return (
    <div className="dash-panel px-5 py-4 flex flex-col justify-between gap-2 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-semibold text-[var(--dash-text-secondary)] truncate">
          {label}
        </span>
        {icon && (
          <span className="text-[var(--dash-text-muted)] flex-shrink-0" aria-hidden="true">
            {icon}
          </span>
        )}
      </div>

      <p
        className={`text-3xl font-bold tracking-[-0.02em] leading-none dash-tabular ${VALUE_TONE_CLASS[tone]}`}
      >
        {value}
      </p>

      <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
        <span className="text-xs text-[var(--dash-text-muted)] truncate">{context}</span>
        <TrendBadge value={trend} periodLabel={trendLabel} />
      </div>
    </div>
  );
}
