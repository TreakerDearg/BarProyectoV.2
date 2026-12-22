import { useState } from "react";
import { Plus, Tag, X } from "lucide-react";
import type { Table, TableTag } from "../../types/table";

interface TableTagsManagerProps {
  table: Table;
  isBusy: boolean;
  onAddTag: (tableId: string, tag: TableTag) => void;
  onRemoveTag: (tableId: string, label: string) => void;
}

const TAG_TYPES: { value: TableTag["type"]; label: string }[] = [
  { value: "allergy", label: "Alergia" },
  { value: "diet", label: "Dieta" },
  { value: "preference", label: "Preferencia" },
  { value: "warning", label: "Aviso" },
];

const TAG_STYLE: Record<TableTag["type"], string> = {
  allergy: "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]",
  warning: "border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] text-[var(--dash-warning-text)]",
  diet: "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]",
  preference: "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]",
  other: "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]",
};

export default function TableTagsManager({
  table,
  isBusy,
  onAddTag,
  onRemoveTag,
}: TableTagsManagerProps) {
  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState("");
  const [type, setType] = useState<TableTag["type"]>("preference");

  const tags = table.tags || [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = label.trim();
    if (!clean) return;
    onAddTag(table._id, {
      label: clean,
      type,
      priority: type === "allergy" || type === "warning" ? "high" : "low",
    });
    setLabel("");
    setAdding(false);
  };

  return (
    <div className="space-y-2.5 border-b border-[var(--dash-border)] pb-4">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--dash-text-secondary)]">
          <Tag className="h-3.5 w-3.5" />
          <span>Etiquetas de servicio</span>
        </span>
        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--dash-accent-text)] hover:underline"
        >
          <Plus className="h-3 w-3" />
          <span>{adding ? "Cancelar" : "Añadir"}</span>
        </button>
      </div>

      {tags.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag.label}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium ${TAG_STYLE[tag.type]}`}
            >
              <span>{tag.label}</span>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onRemoveTag(table._id, tag.label)}
                aria-label={`Quitar etiqueta ${tag.label}`}
                className="opacity-70 hover:opacity-100"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      ) : !adding ? (
        <p className="text-xs text-[var(--dash-text-muted)]">
          Sin alergias ni preferencias registradas.
        </p>
      ) : null}

      {adding && (
        <form onSubmit={handleSubmit} className="space-y-2 pt-1">
          <div className="flex gap-1.5">
            <select
              value={type}
              onChange={(e) => setType(e.target.value as TableTag["type"])}
              aria-label="Tipo de etiqueta"
              className="dash-select h-8 text-xs px-2 pr-7"
            >
              {TAG_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Ej: Celíaco, Silla bebé..."
              maxLength={32}
              autoFocus
              className="h-8 flex-1 min-w-0 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-2.5 text-xs text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:border-[var(--dash-accent)] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={!label.trim() || isBusy}
            className="w-full rounded-lg border border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] py-1.5 text-xs font-semibold text-[var(--dash-accent-text)] disabled:opacity-50"
          >
            Guardar etiqueta
          </button>
        </form>
      )}
    </div>
  );
}
