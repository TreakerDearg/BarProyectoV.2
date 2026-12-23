import { useEffect, useMemo, useState } from "react";
import { Users, Loader2, AlertTriangle } from "lucide-react";
import type { Table } from "../../../tables/types/table";
import { getTables } from "../../../tables/services/tableService";
import { getSpatialCoordinates, getZoneLabel } from "../../../tables/utils/tableFormatters";

interface MiniFloorPlanProps {
  selectedTableId: string;
  onSelectTable: (tableId: string) => void;
  availableTableIds?: string[];
  guests?: number;
}

const ZONE_ORDER = ["all", "indoor", "outdoor", "bar"] as const;

export default function MiniFloorPlan({
  selectedTableId,
  onSelectTable,
  availableTableIds,
  guests = 1,
}: MiniFloorPlanProps) {
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeZone, setActiveZone] = useState<string>("all");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const data = await getTables();
        if (!cancelled) {
          setTables(Array.isArray(data) ? data : []);
        }
      } catch {
        if (!cancelled) setTables([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const availableSet = useMemo(() => {
    if (!availableTableIds) return null;
    return new Set(availableTableIds);
  }, [availableTableIds]);

  const zonesPresent = useMemo(() => {
    const present = new Set(tables.map((t) => t.location || "indoor"));
    return ZONE_ORDER.filter((z) => z === "all" || present.has(z));
  }, [tables]);

  const visibleTables = useMemo(() => {
    if (activeZone === "all") return tables;
    return tables.filter((t) => (t.location || "indoor") === activeZone);
  }, [tables, activeZone]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text-muted)] gap-2">
        <Loader2 size={16} className="animate-spin" />
        Cargando plano del salón...
      </div>
    );
  }

  if (tables.length === 0) {
    return (
      <div className="flex items-center justify-center h-44 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text-muted)]">
        No hay mesas configuradas en el plano.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Selector de zona */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {zonesPresent.map((zone) => {
            const active = activeZone === zone;
            const label = zone === "all" ? "Todo el salón" : getZoneLabel(zone);
            return (
              <button
                key={zone}
                type="button"
                onClick={() => setActiveZone(zone)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                  active
                    ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                    : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Leyenda compacta */}
        <div className="flex items-center gap-3 text-[11px] text-[var(--dash-text-muted)]">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[var(--dash-gold)]" />
            Elegida
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[var(--dash-success)]" />
            Libre
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[var(--dash-text-muted)] opacity-50" />
            Ocupada
          </span>
        </div>
      </div>

      {/* Canvas arquitectónico */}
      <div
        className="relative w-full h-72 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] overflow-hidden"
        style={{
          backgroundImage:
            "radial-gradient(circle, var(--dash-border-strong) 1px, transparent 1px)",
          backgroundSize: "20px 20px",
        }}
      >
        {visibleTables.map((table) => {
          const coords = getSpatialCoordinates(table);
          const isSelected = selectedTableId === table._id;
          const isMaintenance = table.status === "maintenance";
          const isSlotFree = availableSet
            ? availableSet.has(table._id) || isSelected
            : !isMaintenance;
          const tightCapacity = (table.capacity || 0) < guests;
          const disabled = !isSlotFree || isMaintenance;

          return (
            <button
              key={table._id}
              type="button"
              disabled={disabled}
              onClick={() => onSelectTable(isSelected ? "" : table._id)}
              title={`Mesa ${String(table.number).padStart(2, "0")} · ${table.capacity} personas · ${getZoneLabel(table.location)}`}
              style={{
                left: `${coords.x}%`,
                top: `${coords.y}%`,
                transform: "translate(-50%, -50%)",
              }}
              className={`absolute flex flex-col items-center justify-center min-w-[64px] px-2.5 py-2 rounded-xl border text-center transition-all ${
                isSelected
                  ? "border-[var(--dash-gold)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] ring-2 ring-[var(--dash-gold)]/40 z-20"
                  : disabled
                  ? "border-[var(--dash-border)] bg-[var(--dash-surface)]/50 text-[var(--dash-text-muted)] opacity-45 cursor-not-allowed z-10"
                  : tightCapacity
                  ? "border-[var(--dash-warning-border)] bg-[var(--dash-surface)] text-[var(--dash-warning-text)] hover:border-[var(--dash-gold-border)] z-10"
                  : "border-[var(--dash-success-border)] bg-[var(--dash-surface)] text-[var(--dash-text)] hover:border-[var(--dash-gold-border)] z-10"
              }`}
            >
              <span className="text-xs font-semibold tabular-nums leading-tight">
                #{String(table.number).padStart(2, "0")}
              </span>
              <span className="inline-flex items-center gap-0.5 text-[10px] text-[var(--dash-text-muted)] tabular-nums mt-0.5">
                <Users size={10} />
                {table.capacity}
                {tightCapacity && !disabled && (
                  <AlertTriangle size={10} className="text-[var(--dash-warning-text)] ml-0.5" />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
