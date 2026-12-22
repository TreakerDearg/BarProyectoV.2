import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Circle,
  Flame,
  GlassWater,
  Hash,
  Layout,
  Save,
  Sofa,
  Square,
  Users,
  X,
} from "lucide-react";
import type { Table } from "../../types/table";

interface TableFormModalProps {
  table?: Table | null;
  existingTables?: Table[];
  onSave: (table: Table) => void;
  onClose: () => void;
}

const EMPTY_TABLE: Table = {
  _id: "",
  number: 0,
  capacity: 4,
  status: "available",
  location: "indoor",
  notes: "",
  tags: [],
  orders: [],
  x: 50,
  y: 50,
  width: 120,
  height: 120,
  shape: "square",
};

const LOCATION_OPTIONS: {
  value: Table["location"];
  label: string;
  icon: typeof Sofa;
}[] = [
  { value: "indoor", label: "Salón interior", icon: Sofa },
  { value: "outdoor", label: "Terraza", icon: GlassWater },
  { value: "bar", label: "Barra", icon: Flame },
];

const SHAPE_OPTIONS: {
  value: Table["shape"];
  label: string;
  icon: typeof Square;
  wide?: boolean;
}[] = [
  { value: "square", label: "Cuadrada", icon: Square },
  { value: "rect", label: "Rectangular", icon: Square, wide: true },
  { value: "circle", label: "Circular", icon: Circle },
];

const CAPACITY_PRESETS = [2, 4, 6, 8];

export default function TableFormModal({
  table,
  existingTables = [],
  onSave,
  onClose,
}: TableFormModalProps) {
  const nextNumber = useMemo(() => {
    const nums = existingTables.map((t) => t.number || 0);
    return nums.length ? Math.max(...nums) + 1 : 1;
  }, [existingTables]);

  const initialForm = useMemo<Table>(
    () =>
      table
        ? { ...EMPTY_TABLE, ...table, tags: table.tags || [] }
        : { ...EMPTY_TABLE, number: nextNumber },
    [table, nextNumber]
  );

  const [formData, setFormData] = useState<Table>(initialForm);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    const numeric = ["number", "capacity"].includes(name);
    setFormData((prev) => ({
      ...prev,
      [name]: numeric ? Number(value) : value,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.number || formData.number <= 0) {
      setError("El número de mesa debe ser mayor a cero");
      return;
    }
    if (!formData.capacity || formData.capacity < 1) {
      setError("La capacidad mínima es 1 persona");
      return;
    }
    if (
      existingTables.some(
        (t) => t.number === formData.number && t._id !== formData._id
      )
    ) {
      setError(`Ya existe una Mesa #${formData.number}`);
      return;
    }

    onSave(formData);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={table ? `Editar Mesa #${table.number}` : "Nueva mesa"}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--dash-border)] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]">
              <Layout className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--dash-text)]">
                {table ? `Editar Mesa #${table.number}` : "Registrar nueva mesa"}
              </h2>
              <p className="text-xs text-[var(--dash-text-muted)]">
                {table
                  ? "Actualiza ubicación, capacidad o notas operativas"
                  : `Número sugerido: Mesa #${nextNumber}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar formulario de mesa"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col min-h-0">
          <div className="flex-1 overflow-y-auto p-6 space-y-5 dash-scrollbar">
            {error && (
              <div className="rounded-lg border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] px-3.5 py-2.5 text-xs text-[var(--dash-danger-text)]">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Izquierda */}
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="table-number-input"
                      className="block text-xs font-semibold text-[var(--dash-text-secondary)] mb-1.5"
                    >
                      Número de mesa
                    </label>
                    <div className="relative">
                      <Hash className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--dash-gold)]" />
                      <input
                        id="table-number-input"
                        type="number"
                        name="number"
                        min={1}
                        required
                        value={formData.number}
                        onChange={handleChange}
                        className="h-10 w-full rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] pl-9 pr-3 text-sm font-semibold text-[var(--dash-text)] dash-tabular focus:border-[var(--dash-accent)] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="table-capacity-input"
                      className="block text-xs font-semibold text-[var(--dash-text-secondary)] mb-1.5"
                    >
                      Capacidad
                    </label>
                    <div className="relative">
                      <Users className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--dash-gold)]" />
                      <input
                        id="table-capacity-input"
                        type="number"
                        name="capacity"
                        min={1}
                        max={30}
                        required
                        value={formData.capacity}
                        onChange={handleChange}
                        className="h-10 w-full rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] pl-9 pr-3 text-sm font-semibold text-[var(--dash-text)] dash-tabular focus:border-[var(--dash-accent)] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Presets rápidos */}
                <div className="grid grid-cols-4 gap-2">
                  {CAPACITY_PRESETS.map((cap) => {
                    const active = formData.capacity === cap;
                    return (
                      <button
                        key={cap}
                        type="button"
                        onClick={() => setFormData((p) => ({ ...p, capacity: cap }))}
                        className={`rounded-lg border py-2 text-xs font-semibold transition-colors dash-tabular ${
                          active
                            ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                            : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
                        }`}
                      >
                        {cap} pers.
                      </button>
                    );
                  })}
                </div>

                {/* Zona */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-[var(--dash-text-secondary)]">
                    Zona del local
                  </span>
                  <div className="space-y-1.5">
                    {LOCATION_OPTIONS.map(({ value, label, icon: Icon }) => {
                      const active = formData.location === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setFormData((p) => ({ ...p, location: value }))}
                          className={`flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-colors ${
                            active
                              ? "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]"
                              : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          <span>{label}</span>
                          {active && <Check className="ml-auto h-4 w-4" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Derecha */}
              <div className="space-y-5">
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-[var(--dash-text-secondary)]">
                    Forma en plano del salón
                  </span>
                  <div className="grid grid-cols-3 gap-2.5">
                    {SHAPE_OPTIONS.map(({ value, label, icon: Icon, wide }) => {
                      const active = formData.shape === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setFormData((p) => ({ ...p, shape: value }))}
                          className={`flex flex-col items-center justify-center gap-2 rounded-xl border p-3.5 text-xs font-semibold transition-colors ${
                            active
                              ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                              : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                          }`}
                        >
                          <Icon className={`h-5 w-5 ${wide ? "scale-x-125" : ""}`} />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="table-notes-input"
                    className="block text-xs font-semibold text-[var(--dash-text-secondary)] mb-1.5"
                  >
                    Notas de servicio
                  </label>
                  <textarea
                    id="table-notes-input"
                    name="notes"
                    rows={4}
                    value={formData.notes || ""}
                    onChange={handleChange}
                    placeholder="Ej: Cerca de ventana, mesa adaptable para grupos, acceso silla de ruedas..."
                    className="w-full resize-none rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 text-sm text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:border-[var(--dash-accent)] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2.5 border-t border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface)] px-4 h-10 text-sm font-semibold text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--dash-gold)] px-5 h-10 text-sm font-bold text-[#09090B] hover:brightness-105 transition-all"
            >
              <Save className="h-4 w-4" />
              <span>{table ? "Guardar cambios" : "Crear mesa"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
