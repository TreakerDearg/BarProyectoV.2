import { useRef } from "react";
import { Move } from "lucide-react";
import type { Table } from "../../types/table";
import FloorSpatialNode from "./FloorSpatialNode";

interface FloorBlueprintCanvasProps {
  tables: Table[];
  selectedTable: Table | null;
  isEditMode: boolean;
  onSelect: (table: Table) => void;
  onLayoutChange: (id: string, x: number, y: number) => void;
}

export default function FloorBlueprintCanvas({
  tables,
  selectedTable,
  isEditMode,
  onSelect,
  onLayoutChange,
}: FloorBlueprintCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const handleDrop = (e: React.DragEvent) => {
    if (!isEditMode || !containerRef.current) return;
    e.preventDefault();
    const tableId = e.dataTransfer.getData("text/plain");
    if (!tableId) return;

    const rect = containerRef.current.getBoundingClientRect();
    const rawX = ((e.clientX - rect.left) / rect.width) * 100;
    const rawY = ((e.clientY - rect.top) / rect.height) * 100;
    const clampedX = Math.round(Math.max(8, Math.min(92, rawX)));
    const clampedY = Math.round(Math.max(10, Math.min(90, rawY)));
    onLayoutChange(tableId, clampedX, clampedY);
  };

  return (
    <div
      ref={containerRef}
      onDragOver={(e) => {
        if (isEditMode) {
          e.preventDefault();
          e.dataTransfer.dropEffect = "move";
        }
      }}
      onDrop={handleDrop}
      className="relative h-full min-h-[520px] w-full overflow-hidden rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]"
      style={{
        backgroundImage:
          "radial-gradient(circle, var(--dash-border-strong) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    >
      {isEditMode && (
        <div className="absolute left-4 top-4 z-30 inline-flex items-center gap-2 rounded-lg border border-[var(--dash-gold-border)] bg-[var(--dash-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--dash-gold-text)] shadow">
          <Move className="h-3.5 w-3.5" />
          <span>Arrastra las mesas para ajustar la distribución del salón</span>
        </div>
      )}

      {tables.map((table) => (
        <FloorSpatialNode
          key={table._id}
          table={table}
          selected={selectedTable?._id === table._id}
          isEditMode={isEditMode}
          onSelect={() => onSelect(table)}
          onDragEnd={onLayoutChange}
          containerRef={containerRef}
        />
      ))}
    </div>
  );
}
