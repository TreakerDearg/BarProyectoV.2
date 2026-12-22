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
          ? "bg-[var(--dash-success-tint)] text-[var(--dash-success-text)] border-[var(--dash-success-border)]"
          : "bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)] border-[var(--dash-danger-border)]"
      }`}
    >
      <span>{isPositive ? `+${value}%` : `${value}%`}</span>
      {periodLabel && (
        <span className="font-normal text-[var(--dash-text-secondary)]">
          {periodLabel}
        </span>
      )}
    </span>
  );
}
