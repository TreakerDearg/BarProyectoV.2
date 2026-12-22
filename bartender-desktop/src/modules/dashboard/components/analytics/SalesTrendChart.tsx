import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { TrendingUp } from "lucide-react";
import type { SalesDataPoint } from "../../types/dashboard.types";
import { formatCurrency, formatShortDate } from "../../utils/formatters";
import { useThemeStore } from "../../../../store/themeStore";
import SectionState from "../shared/SectionState";
import TrendBadge from "../shared/TrendBadge";

interface SalesTrendChartProps {
  salesData: SalesDataPoint[];
  totalSales: number;
  salesTrend?: number | null;
  loading?: boolean;
}

interface TooltipPayloadItem {
  name?: string;
  value?: number;
  payload?: SalesDataPoint;
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  return (
    <div
      className="rounded-lg bg-[var(--dash-surface)] border border-[var(--dash-border-strong)] px-3.5 py-2.5"
      style={{ boxShadow: "var(--dash-shadow-popover)" }}
    >
      <p className="text-xs font-semibold text-[var(--dash-text-secondary)] mb-1">
        {label ? formatShortDate(label) : ""}
      </p>
      <p className="text-sm font-bold text-[var(--dash-gold-text)] dash-tabular">
        {formatCurrency(row?.total ?? 0)}
      </p>
      {row && (
        <p className="text-xs text-[var(--dash-text-muted)] mt-0.5 dash-tabular">
          {row.orders} {row.orders === 1 ? "cuenta" : "cuentas"}
        </p>
      )}
    </div>
  );
}

export default function SalesTrendChart({
  salesData,
  totalSales,
  salesTrend,
  loading = false,
}: SalesTrendChartProps) {
  const theme = useThemeStore((s) => s.theme);
  const safeData = Array.isArray(salesData) ? salesData : [];
  const hasSales = safeData.some((d) => d.total > 0);

  const strokeColor = theme === "light" ? "#7C3AED" : "#A78BFA";
  const gridColor = theme === "light" ? "#E4E4E7" : "#27272A";
  const axisColor = theme === "light" ? "#71717A" : "#A1A1AA";
  const activeDotStroke = theme === "light" ? "#FFFFFF" : "#121216";

  return (
    <section className="dash-panel p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[var(--dash-text)]">
            ¿Cómo evolucionaron las ventas en el período?
          </h3>
          <p className="text-xs text-[var(--dash-text-muted)] mt-0.5 dash-tabular">
            Total acumulado: {formatCurrency(totalSales)}
          </p>
        </div>
        {hasSales && <TrendBadge value={salesTrend} periodLabel="vs período previo" />}
      </div>

      {loading ? (
        <SectionState status="loading" title="Cargando ventas" description="" skeletonHeight="h-52" />
      ) : !hasSales ? (
        <SectionState
          status="empty"
          title="Sin ventas registradas en este rango"
          description="Cuando se cierren pedidos o pagos dentro del período elegido verás la curva diaria aquí."
          icon={<TrendingUp size={22} />}
        />
      ) : (
        <div className="h-56 min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={200}>
            <AreaChart data={safeData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="obsidianVioletFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={strokeColor} stopOpacity={theme === "light" ? 0.22 : 0.28} />
                  <stop offset="95%" stopColor={strokeColor} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fill: axisColor, fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={formatShortDate}
              />
              <YAxis
                tick={{ fill: axisColor, fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v) => (v >= 1000 ? `$${Math.round(v / 1000)}k` : `$${v}`)}
                width={48}
              />
              <Tooltip content={<ChartTooltip />} />
              <Area
                type="monotone"
                dataKey="total"
                stroke={strokeColor}
                strokeWidth={2}
                fill="url(#obsidianVioletFill)"
                dot={false}
                activeDot={{ r: 4, fill: "#F0B429", stroke: activeDotStroke, strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
