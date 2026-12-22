import type { ReactNode } from "react";
import TrendBadge from "./TrendBadge";

export interface MetricTileProps {
  label: string;
  value: string;
  context: string;
  tone?: "neutral" | "accent" | "success" | "warning" | "danger" | "info";
  trend?: number | null;
  trendLabel?: string;
  icon?: ReactNode;
}

const VALUE_TONE_CLASS: Record<NonNullable<MetricTileProps["tone"]>, string> = {
  neutral: "text-[#F4EFEA]",
  accent: "text-[#E59D42]",
  success: "text-[#6BC08D]",
  warning: "text-[#E59D42]",
  danger: "text-[#EA7A77]",
  info: "text-[#7EB3D6]",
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
        <span className="text-[13px] font-semibold text-[#B8B0A6] truncate">
          {label}
        </span>
        {icon && (
          <span className="text-[#91887E] flex-shrink-0" aria-hidden="true">
            {icon}
          </span>
        )}
      </div>

      <p className={`text-3xl font-bold tracking-[-0.02em] leading-none dash-tabular ${VALUE_TONE_CLASS[tone]}`}>
        {value}
      </p>

      <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
        <span className="text-xs text-[#91887E] truncate">{context}</span>
        <TrendBadge value={trend} periodLabel={trendLabel} />
      </div>
    </div>
  );
}
