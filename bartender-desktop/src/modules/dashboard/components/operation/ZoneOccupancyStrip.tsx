import { Armchair, Trees, Wine } from "lucide-react";
import type { TablesByZone } from "../../types/dashboard.types";

interface ZoneOccupancyStripProps {
  tablesByZone: TablesByZone;
}

const ZONE_CONFIG = [
  {
    key: "indoor" as const,
    label: "Salón interior",
    icon: Armchair,
  },
  {
    key: "outdoor" as const,
    label: "Terraza y patio",
    icon: Trees,
  },
  {
    key: "bar" as const,
    label: "Barra",
    icon: Wine,
  },
];

export default function ZoneOccupancyStrip({ tablesByZone }: ZoneOccupancyStripProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {ZONE_CONFIG.map(({ key, label, icon: Icon }) => {
        const zone = tablesByZone?.[key] ?? {
          available: 0,
          occupied: 0,
          reserved: 0,
          maintenance: 0,
          total: 0,
          capacity: 0,
        };
        const busy = zone.occupied + zone.reserved;
        const pct = zone.total > 0 ? Math.round((busy / zone.total) * 100) : 0;

        return (
          <div key={key} className="dash-panel-inset px-3.5 py-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--dash-text)]">
                <Icon size={14} className="text-[var(--dash-accent-text)]" aria-hidden="true" />
                <span>{label}</span>
              </span>
              <span className="text-xs font-bold text-[var(--dash-text-secondary)] dash-tabular">
                {zone.total > 0 ? `${zone.occupied}/${zone.total}` : "0"}
              </span>
            </div>

            <div className="h-1.5 rounded-full bg-[var(--dash-border)] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${pct}%`,
                  backgroundColor:
                    pct > 80
                      ? "var(--dash-danger)"
                      : pct > 45
                        ? "var(--dash-warning)"
                        : "var(--dash-accent)",
                }}
              />
            </div>

            <p className="text-[11px] text-[var(--dash-text-muted)] dash-tabular">
              {zone.total === 0
                ? "Sin mesas asignadas"
                : `${zone.available} libres · ${zone.reserved} reservadas`}
            </p>
          </div>
        );
      })}
    </div>
  );
}
