import { LayoutGrid, Move, Plus, RotateCcw } from "lucide-react";
import type { Table } from "../../types/table";
import TableGridCard from "./TableGridCard";
import FloorBlueprintCanvas from "./FloorBlueprintCanvas";

interface FloorWorkspaceProps {
  tables: Table[];
  loading: boolean;
  selectedTable: Table | null;
  view: "grid" | "spatial";
  isEditMode: boolean;
  hasFilters: boolean;
  onSelect: (table: Table) => void;
  onToggleEditMode: () => void;
  onLayoutChange: (id: string, x: number, y: number) => void;
  onCreateTable: () => void;
  onClearFilters: () => void;
}

const LEGEND_ITEMS = [
  { label: "Libre", color: "var(--dash-success)" },
  { label: "Abierta", color: "var(--dash-gold)" },
  { label: "En consumo", color: "var(--dash-warning)" },
  { label: "Pago parcial", color: "var(--dash-accent)" },
  { label: "Reservada", color: "var(--dash-accent)" },
  { label: "Limpieza", color: "var(--dash-danger)" },
];

export default function FloorWorkspace({
  tables,
  loading,
  selectedTable,
  view,
  isEditMode,
  hasFilters,
  onSelect,
  onToggleEditMode,
  onLayoutChange,
  onCreateTable,
  onClearFilters,
}: FloorWorkspaceProps) {
  return (
    <section className="flex flex-1 flex-col gap-3 min-w-0" aria-label="Distribución de mesas">
      {/* Subcabecera con leyenda inline (no se superpone sobre ninguna mesa) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--dash-text-muted)]">
          {LEGEND_ITEMS.map((item) => (
            <span key={item.label} className="inline-flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span>{item.label}</span>
            </span>
          ))}
        </div>

        {view === "spatial" && (
          <button
            type="button"
            onClick={onToggleEditMode}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors min-h-[34px] ${
              isEditMode
                ? "border-[var(--dash-gold)] bg-[var(--dash-gold)] text-[#09090B]"
                : "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] hover:border-[var(--dash-border-strong)]"
            }`}
          >
            <Move className="h-3.5 w-3.5" />
            <span>{isEditMode ? "Terminar edición" : "Editar plano"}</span>
          </button>
        )}
      </div>

      {/* Contenido principal */}
      {loading && tables.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 opacity-60" aria-busy="true">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div key={i} className="dash-panel h-40 p-4 space-y-3">
              <div className="h-5 w-24 rounded bg-[var(--dash-surface-elevated)]" />
              <div className="h-6 w-28 rounded bg-[var(--dash-surface-elevated)]" />
              <div className="h-4 w-full rounded bg-[var(--dash-surface-elevated)] mt-auto" />
            </div>
          ))}
        </div>
      ) : tables.length === 0 ? (
        <div className="dash-panel flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]">
            <LayoutGrid className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-base font-bold text-[var(--dash-text)]">
            {hasFilters
              ? "No hay mesas que coincidan con los filtros"
              : "Todavía no hay mesas registradas"}
          </h2>
          <p className="mt-1.5 max-w-md text-xs sm:text-sm text-[var(--dash-text-muted)]">
            {hasFilters
              ? "Limpia los filtros de zona, estado o búsqueda para volver a ver todo el salón."
              : "Crea tu primera mesa para empezar a gestionar turnos, comandas y cobros."}
          </p>
          <div className="mt-5">
            {hasFilters ? (
              <button
                type="button"
                onClick={onClearFilters}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--dash-border-strong)] bg-[var(--dash-surface-elevated)] px-4 h-10 text-xs sm:text-sm font-semibold text-[var(--dash-text)] hover:border-[var(--dash-accent)]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Limpiar filtros</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onCreateTable}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--dash-accent)] hover:bg-[var(--dash-accent-hover)] text-[var(--dash-on-accent)] px-4 h-10 text-xs sm:text-sm font-semibold"
              >
                <Plus className="h-4 w-4" />
                <span>Nueva mesa</span>
              </button>
            )}
          </div>
        </div>
      ) : view === "spatial" ? (
        <FloorBlueprintCanvas
          tables={tables}
          selectedTable={selectedTable}
          isEditMode={isEditMode}
          onSelect={onSelect}
          onLayoutChange={onLayoutChange}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-3.5">
          {tables.map((table) => (
            <TableGridCard
              key={table._id}
              table={table}
              selected={selectedTable?._id === table._id}
              onSelect={() => onSelect(table)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
