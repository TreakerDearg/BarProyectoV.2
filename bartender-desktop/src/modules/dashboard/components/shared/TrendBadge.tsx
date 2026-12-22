interface TrendBadgeProps {
  value: number | null | undefined;
  periodLabel?: string;
}

export default function TrendBadge({ value, periodLabel }: TrendBadgeProps) {
  if (value == null || Number.isNaN(value) || value === 0) {
    return null;
  }

  const isPositive = value > 0;

  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md border dash-tabular ${
        isPositive
          ? "bg-[#4A9D6B]/14 text-[#6BC08D] border-[#4A9D6B]/30"
          : "bg-[#D9534F]/14 text-[#EA7A77] border-[#D9534F]/30"
      }`}
    >
      <span>{isPositive ? `+${value}%` : `${value}%`}</span>
      {periodLabel && <span className="font-normal text-[#B8B0A6]">{periodLabel}</span>}
    </span>
  );
}
