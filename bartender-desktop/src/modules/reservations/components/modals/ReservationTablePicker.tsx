import { useEffect, useMemo, useState } from "react";
import { LayoutGrid, ListFilter, Loader2, Users, AlertTriangle } from "lucide-react";
import { getAvailableTables } from "../../services/reservationService";
import { getZoneLabel } from "../../utils/reservationFormatters";
import type { ReservationTableRef } from "../../types/reservation";
import MiniFloorPlan from "./MiniFloorPlan";

interface AvailableTableItem {
  _id: string;
  number: number;
  capacity: number;
  location?: string;
}

interface ReservationTablePickerProps {
  startTimeIso: string;
  endTimeIso: string;
  guests: number;
  selectedTableId: string;
  onSelectTable: (tableId: string) => void;
  initialTableRef?: ReservationTableRef | null;
}

export default function ReservationTablePicker({
  startTimeIso,
  endTimeIso,
  guests,
  selectedTableId,
  onSelectTable,
  initialTableRef,
}: ReservationTablePickerProps) {
  const [viewMode, setViewMode] = useState<"list" | "plan">("list");
  const [tables, setTables] = useState<AvailableTableItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!startTimeIso || !endTimeIso) {
      setTables([]);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const list = await getAvailableTables({
          startTime: startTimeIso,
          endTime: endTimeIso,
          guests,
        });
        if (!cancelled) {
          const base = Array.isArray(list) ? list : [];
          // Asegurar que la mesa actual al editar siga siendo visible aunque ya pertenezca a esta reserva
          if (initialTableRef && (initialTableRef._id || initialTableRef.id)) {
            const initId = initialTableRef._id || initialTableRef.id || "";
            if (initId && !base.some((t) => t._id === initId)) {
              base.unshift({
                _id: initId,
                number: initialTableRef.number,
                capacity: initialTableRef.capacity || guests,
                location: initialTableRef.location || "indoor",
              });
            }
          }
          setTables(base);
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
  }, [startTimeIso, endTimeIso, guests, initialTableRef]);

  const availableIds = useMemo(() => tables.map((t) => t._id), [tables]);

  const groupedTables = useMemo(() => {
    const groups: Record<string, AvailableTableItem[]> = {};
    for (const t of tables) {
      const zone = getZoneLabel(t.location);
      if (!groups[zone]) groups[zone] = [];
      groups[zone].push(t);
    }
    return Object.entries(groups).map(([zone, items]) => ({
      zone,
      items: [...items].sort((a, b) => a.number - b.number),
    }));
  }, [tables]);

  const selectedTableObj = useMemo(
    () => tables.find((t) => t._id === selectedTableId) || null,
    [tables, selectedTableId]
  );

  return (
    <div className="space-y-3">
      {/* Barra superior del selector */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-xs font-medium text-[var(--dash-text)]">
            Mesa asignada (opcional)
          </span>
          <p className="text-[11px] text-[var(--dash-text-muted)]">
            {selectedTableObj
              ? `Mesa #${String(selectedTableObj.number).padStart(2, "0")} · ${selectedTableObj.capacity} lugares · ${getZoneLabel(selectedTableObj.location)}`
              : "Sin mesa asignada. Puedes asignarla al llegar o elegir una ahora."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {selectedTableId && (
            <button
              type="button"
              onClick={() => onSelectTable("")}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-[var(--dash-border)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
            >
              Quitar mesa
            </button>
          )}
          <div className="inline-flex rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                viewMode === "list"
                  ? "bg-[var(--dash-surface)] text-[var(--dash-text)] shadow-xs"
                  : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
              }`}
            >
              <ListFilter size={13} />
              Lista por zona
            </button>
            <button
              type="button"
              onClick={() => setViewMode("plan")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                viewMode === "plan"
                  ? "bg-[var(--dash-surface)] text-[var(--dash-text)] shadow-xs"
                  : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
              }`}
            >
              <LayoutGrid size={13} />
              Ver plano
            </button>
          </div>
        </div>
      </div>

      {!startTimeIso || !endTimeIso ? (
        <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-4 text-xs text-[var(--dash-text-muted)] text-center">
          Define horario de inicio y salida para consultar mesas disponibles.
        </div>
      ) : viewMode === "plan" ? (
        <MiniFloorPlan
          selectedTableId={selectedTableId}
          onSelectTable={onSelectTable}
          availableTableIds={availableIds}
          guests={guests}
        />
      ) : loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-5 text-xs text-[var(--dash-text-muted)]">
          <Loader2 size={15} className="animate-spin" />
          Consultando mesas libres en ese horario...
        </div>
      ) : groupedTables.length === 0 ? (
        <div className="rounded-xl border border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] p-3.5 text-xs text-[var(--dash-warning-text)]">
          No hay mesas libres para {guests} personas en ese rango horario. Puedes guardarla sin mesa y reasignar al llegar.
        </div>
      ) : (
        <div className="space-y-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 max-h-60 overflow-y-auto">
          {groupedTables.map(({ zone, items }) => (
            <div key={zone} className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--dash-text-muted)]">
                {zone} ({items.length})
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {items.map((table) => {
                  const selected = selectedTableId === table._id;
                  const tight = table.capacity < guests;
                  return (
                    <button
                      key={table._id}
                      type="button"
                      onClick={() => onSelectTable(selected ? "" : table._id)}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl border text-left transition-colors ${
                        selected
                          ? "border-[var(--dash-gold)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                          : "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text)] hover:border-[var(--dash-gold-border)]"
                      }`}
                    >
                      <span className="text-xs font-semibold tabular-nums">
                        #{String(table.number).padStart(2, "0")}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-[var(--dash-text-muted)] tabular-nums">
                        <Users size={11} />
                        {table.capacity}
                        {tight && (
                          <AlertTriangle
                            size={11}
                            className="text-[var(--dash-warning-text)]"
                          />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
