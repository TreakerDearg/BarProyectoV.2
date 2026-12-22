import React from "react";
import type { Table } from "../../types/table";
import {
  formatCurrency,
  getSpatialCoordinates,
  getTableFinancials,
  resolveTableVisualState,
} from "../../utils/tableFormatters";

interface FloorSpatialNodeProps {
  table: Table;
  selected: boolean;
  isEditMode: boolean;
  onSelect: () => void;
  onDragEnd: (id: string, x: number, y: number) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

export default function FloorSpatialNode({
  table,
  selected,
  isEditMode,
  onSelect,
  onDragEnd,
  containerRef,
}: FloorSpatialNodeProps) {
  const coords = getSpatialCoordinates(table);
  const visual = resolveTableVisualState(table);
  const { totalAmount } = getTableFinancials(table);

  const width = table.width || 116;
  const height = table.height || 116;
  const isCircle = table.shape === "circle";
  const cap = table.capacity || 4;

  const handleDragStart = (e: React.DragEvent) => {
    if (!isEditMode) {
      e.preventDefault();
      return;
    }
    e.dataTransfer.setData("text/plain", table._id);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragEnd = (e: React.DragEvent) => {
    if (!isEditMode || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const el = e.currentTarget as HTMLElement;
    const nodeRect = el.getBoundingClientRect();
    const centerX = nodeRect.left + nodeRect.width / 2;
    const centerY = nodeRect.top + nodeRect.height / 2;
    const nextX = Math.round(Math.max(8, Math.min(92, ((centerX - rect.left) / rect.width) * 100)));
    const nextY = Math.round(Math.max(10, Math.min(90, ((centerY - rect.top) / rect.height) * 100)));
    onDragEnd(table._id, nextX, nextY);
  };

  const renderChairs = () => {
    const chairs: { id: string; style: React.CSSProperties; cls: string }[] = [];
    if (isCircle) {
      const radius = 55;
      for (let i = 0; i < Math.min(cap, 10); i++) {
        const angle = (i * 2 * Math.PI) / Math.min(cap, 10) - Math.PI / 2;
        chairs.push({
          id: `c-${i}`,
          style: {
            left: `${50 + Math.cos(angle) * radius}%`,
            top: `${50 + Math.sin(angle) * radius}%`,
            transform: "translate(-50%, -50%)",
          },
          cls: "h-2.5 w-2.5 rounded-full",
        });
      }
    } else if (cap <= 2) {
      chairs.push(
        { id: "l", style: { left: "-6px", top: "50%", transform: "translateY(-50%)" }, cls: "h-5 w-1.5 rounded-l" },
        { id: "r", style: { right: "-6px", top: "50%", transform: "translateY(-50%)" }, cls: "h-5 w-1.5 rounded-r" }
      );
    } else if (cap <= 4) {
      chairs.push(
        { id: "t", style: { top: "-6px", left: "50%", transform: "translateX(-50%)" }, cls: "h-1.5 w-5 rounded-t" },
        { id: "b", style: { bottom: "-6px", left: "50%", transform: "translateX(-50%)" }, cls: "h-1.5 w-5 rounded-b" },
        { id: "l", style: { left: "-6px", top: "50%", transform: "translateY(-50%)" }, cls: "h-5 w-1.5 rounded-l" },
        { id: "r", style: { right: "-6px", top: "50%", transform: "translateY(-50%)" }, cls: "h-5 w-1.5 rounded-r" }
      );
    } else {
      ["30%", "70%"].forEach((pos, idx) => {
        chairs.push(
          { id: `t${idx}`, style: { top: "-6px", left: pos, transform: "translateX(-50%)" }, cls: "h-1.5 w-4 rounded-t" },
          { id: `b${idx}`, style: { bottom: "-6px", left: pos, transform: "translateX(-50%)" }, cls: "h-1.5 w-4 rounded-b" }
        );
      });
      chairs.push(
        { id: "l", style: { left: "-6px", top: "50%", transform: "translateY(-50%)" }, cls: "h-5 w-1.5 rounded-l" },
        { id: "r", style: { right: "-6px", top: "50%", transform: "translateY(-50%)" }, cls: "h-5 w-1.5 rounded-r" }
      );
    }

    return (
      <div className="pointer-events-none absolute inset-0">
        {chairs.map((c) => (
          <div
            key={c.id}
            style={{
              ...c.style,
              backgroundColor:
                table.status === "occupied" ? visual.dotColor : "var(--dash-border-strong)",
              opacity: table.status === "occupied" ? 0.65 : 0.7,
            }}
            className={`absolute ${c.cls}`}
          />
        ))}
      </div>
    );
  };

  return (
    <button
      type="button"
      draggable={isEditMode}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onClick={() => {
        if (!isEditMode) onSelect();
      }}
      style={{
        left: `${coords.x}%`,
        top: `${coords.y}%`,
        width: `${width}px`,
        height: `${height}px`,
        marginLeft: `-${width / 2}px`,
        marginTop: `-${height / 2}px`,
        zIndex: selected ? 30 : 10,
      }}
      className={`absolute flex flex-col items-center justify-center p-2.5 text-center border transition-colors select-none ${
        isCircle ? "rounded-full" : "rounded-2xl"
      } ${
        isEditMode
          ? "cursor-move border-dashed border-[var(--dash-gold)] bg-[var(--dash-surface-elevated)]"
          : selected
            ? "border-[var(--dash-accent)] bg-[var(--dash-accent-tint)] ring-2 ring-[var(--dash-accent)]"
            : `${visual.cardClass} cursor-pointer`
      }`}
    >
      {renderChairs()}

      <span
        className="h-2 w-2 rounded-full mb-1"
        style={{ backgroundColor: visual.dotColor }}
      />
      <span className="text-base font-bold text-[var(--dash-text)] dash-tabular leading-none">
        #{table.number}
      </span>
      <span className="mt-1 text-[11px] font-medium text-[var(--dash-text-muted)] dash-tabular">
        {cap} pers.
      </span>
      {table.status === "occupied" && totalAmount > 0 ? (
        <span className="mt-1 text-[11px] font-bold text-[var(--dash-gold-text)] dash-tabular">
          {formatCurrency(totalAmount)}
        </span>
      ) : (
        <span className="mt-1 text-[10px] font-semibold text-[var(--dash-text-secondary)]">
          {visual.shortLabel}
        </span>
      )}
    </button>
  );
}
