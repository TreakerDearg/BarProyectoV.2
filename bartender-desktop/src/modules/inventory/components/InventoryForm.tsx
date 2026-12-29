import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  DollarSign,
  Image as ImageIcon,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";
import type { InventoryItem } from "../types/inventory";
import {
  STOCK_STATUS_META,
  formatCurrency,
  getStockLevelPercent,
  getStockStatus,
} from "../utils/inventoryHelpers";

const EMPTY_FORM: InventoryItem = {
  name: "",
  description: "",
  category: "",
  supplier: "",
  unit: "unit",
  sector: "bar",
  location: "storage",
  stock: 0,
  minStock: 5,
  maxStock: 100,
  cost: 0,
  isActive: true,
  image: "",
};

const UNITS: { value: InventoryItem["unit"]; label: string }[] = [
  { value: "unit", label: "u - Unidad" },
  { value: "ml", label: "ml - Mililitros" },
  { value: "l", label: "l - Litros" },
  { value: "g", label: "g - Gramos" },
  { value: "kg", label: "kg - Kilogramos" },
  { value: "oz", label: "oz - Onzas" },
  { value: "portion", label: "Porción" },
];

interface InventoryFormProps {
  item?: InventoryItem | null;
  categories?: string[];
  onSave: (item: InventoryItem, imageFile?: File | null) => Promise<void>;
  onClose: () => void;
}

function inputCls() {
  return "w-full rounded-xl px-3 py-2 text-xs text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] bg-[var(--dash-surface-subtle)] border border-[var(--dash-border)] focus:outline-none focus:border-[var(--dash-gold-border)]";
}

export default function InventoryForm({
  item,
  categories = [],
  onSave,
  onClose,
}: InventoryFormProps) {
  const [form, setForm] = useState<InventoryItem>(() =>
    item ? { ...EMPTY_FORM, ...item } : { ...EMPTY_FORM }
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>(item?.image || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const status = getStockStatus(form);
  const meta = STOCK_STATUS_META[status];
  const pct = getStockLevelPercent(form);
  const investment = Math.max(0, Number(form.stock ?? 0)) * Math.max(0, Number(form.cost ?? 0));

  const handleImagePick = (file: File | null) => {
    if (!file) return;
    if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
    setImageFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.name.trim()) {
      setError("El nombre del insumo es obligatorio.");
      return;
    }
    if (!form.category.trim()) {
      setError("La categoría es obligatoria.");
      return;
    }
    const min = Math.max(0, Number(form.minStock ?? 0));
    const max = Math.max(min, Number(form.maxStock ?? 0));

    setSaving(true);
    try {
      await onSave(
        {
          ...form,
          name: form.name.trim(),
          category: form.category.trim().toLowerCase(),
          supplier: (form.supplier || "").trim(),
          stock: Math.max(0, Number(form.stock ?? 0)),
          minStock: min,
          maxStock: max,
          cost: Math.max(0, Number(form.cost ?? 0)),
        },
        imageFile
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo guardar el insumo"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pb-20">
      <div className="dash-panel p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Volver"
            className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]"
          >
            <ArrowLeft size={15} />
          </button>
          <div className="min-w-0">
            <h1 className="text-base font-semibold text-[var(--dash-text)] truncate">
              {item?._id ? `Editar insumo: ${item.name}` : "Nuevo insumo"}
            </h1>
            <p className="text-xs text-[var(--dash-text-muted)]">
              Define niveles mínimo y máximo en la misma unidad para alertas exactas.
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={form.isActive !== false}
          onClick={() =>
            setForm((prev) => ({ ...prev, isActive: prev.isActive === false }))
          }
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs font-medium text-[var(--dash-text)] shrink-0"
        >
          <span
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
              form.isActive !== false
                ? "border-[var(--dash-success-border)] bg-[var(--dash-success)]"
                : "border-[var(--dash-border)] bg-[var(--dash-surface)]"
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                form.isActive !== false ? "translate-x-[18px]" : "translate-x-[2px]"
              }`}
            />
          </span>
          <span className="hidden sm:inline">
            {form.isActive !== false ? "Activo" : "Inactivo"}
          </span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-xs text-[var(--dash-danger-text)]"
        >
          <AlertTriangle size={14} />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Izquierda */}
        <div className="lg:col-span-7 space-y-4">
          <section className="dash-panel p-4 space-y-3">
            <h2 className="text-xs font-semibold text-[var(--dash-text)]">
              Identificación
            </h2>
            <div>
              <label className="text-xs font-medium text-[var(--dash-text-secondary)] block mb-1.5">
                Nombre del insumo *
              </label>
              <input
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Ej: Gin London Dry"
                className={inputCls()}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-[var(--dash-text-secondary)] block mb-1.5">
                  Categoría *
                </label>
                <input
                  list="inv-cats"
                  value={form.category}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, category: e.target.value }))
                  }
                  placeholder="Ej: Destilados"
                  className={inputCls()}
                />
                <datalist id="inv-cats">
                  {categories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--dash-text-secondary)] block mb-1.5">
                  Proveedor
                </label>
                <input
                  value={form.supplier || ""}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, supplier: e.target.value }))
                  }
                  placeholder="Ej: Distribuidora Sur"
                  className={inputCls()}
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--dash-text-secondary)] block mb-1.5">
                Notas internas
              </label>
              <textarea
                rows={2}
                value={form.description || ""}
                onChange={(e) =>
                  setForm((p) => ({ ...p, description: e.target.value }))
                }
                placeholder="Presentación, graduación o notas..."
                className={`${inputCls()} resize-none`}
              />
            </div>
          </section>

          <section className="dash-panel p-4 space-y-3">
            <h2 className="text-xs font-semibold text-[var(--dash-text)]">
              Niveles de stock y alertas
            </h2>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-medium text-[var(--dash-text-secondary)] block mb-1.5">
                  Actual
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={form.stock}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, stock: Number(e.target.value) }))
                  }
                  className={`${inputCls()} dash-tabular font-semibold`}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--dash-text-secondary)] block mb-1.5">
                  Mínimo
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={form.minStock}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, minStock: Number(e.target.value) }))
                  }
                  className={`${inputCls()} dash-tabular`}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--dash-text-secondary)] block mb-1.5">
                  Máximo
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={form.maxStock}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, maxStock: Number(e.target.value) }))
                  }
                  className={`${inputCls()} dash-tabular`}
                />
              </div>
            </div>

            <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--dash-text-muted)]">
                  Estado proyectado
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${meta.badgeCls}`}
                >
                  {meta.label} ({pct}%)
                </span>
              </div>
              <div className="h-2 rounded-full bg-[var(--dash-surface)] overflow-hidden">
                <div
                  className={`h-full rounded-full ${meta.barCls}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </section>

          <section className="dash-panel p-4 space-y-3">
            <div className="flex items-center gap-2">
              <DollarSign size={14} className="text-[var(--dash-gold-text)]" />
              <h2 className="text-xs font-semibold text-[var(--dash-text)]">
                Costos y valuación
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div>
                <label className="text-xs font-medium text-[var(--dash-text-secondary)] block mb-1.5">
                  Costo por {form.unit} ($)
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={form.cost}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, cost: Number(e.target.value) }))
                  }
                  className={`${inputCls()} dash-tabular`}
                />
              </div>
              <div className="rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] p-3">
                <p className="text-[10px] text-[var(--dash-gold-text)]">
                  Inversión en stock
                </p>
                <p className="text-lg font-bold text-[var(--dash-text)] dash-tabular">
                  {formatCurrency(investment)}
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Derecha */}
        <div className="lg:col-span-5 space-y-4">
          <section className="dash-panel p-4 space-y-3">
            <div className="flex items-center gap-2">
              <ImageIcon size={14} className="text-[var(--dash-gold-text)]" />
              <h2 className="text-xs font-semibold text-[var(--dash-text)]">
                Imagen (opcional)
              </h2>
            </div>
            {preview ? (
              <div className="relative aspect-[16/9] rounded-xl overflow-hidden border border-[var(--dash-border)]">
                <img
                  src={preview}
                  alt="Vista previa"
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
                    setImageFile(null);
                    setPreview("");
                    setForm((p) => ({ ...p, image: "" }));
                  }}
                  aria-label="Quitar imagen"
                  className="absolute top-2 right-2 p-1.5 rounded-lg bg-[var(--dash-surface)]/95 border border-[var(--dash-danger-border)] text-[var(--dash-danger-text)]"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center gap-1.5 py-6 rounded-xl border border-dashed border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] cursor-pointer hover:border-[var(--dash-gold-border)]">
                <Upload size={18} className="text-[var(--dash-text-muted)]" />
                <span className="text-xs font-medium text-[var(--dash-text)]">
                  Subir foto del insumo
                </span>
                <span className="text-[10px] text-[var(--dash-text-muted)]">
                  PNG, JPG o WebP
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => handleImagePick(e.target.files?.[0] || null)}
                />
              </label>
            )}
          </section>

          <section className="dash-panel p-4 space-y-3">
            <h2 className="text-xs font-semibold text-[var(--dash-text)]">
              Clasificación operativa
            </h2>

            <div>
              <label className="text-xs font-medium text-[var(--dash-text-secondary)] block mb-1.5">
                Unidad de medida
              </label>
              <select
                value={form.unit}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    unit: e.target.value as InventoryItem["unit"],
                  }))
                }
                className={inputCls()}
              >
                {UNITS.map((u) => (
                  <option key={u.value} value={u.value}>
                    {u.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="text-xs font-medium text-[var(--dash-text-secondary)] mb-1.5">
                Sector operativo
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "bar", label: "Barra" },
                    { id: "kitchen", label: "Cocina" },
                    { id: "general", label: "General" },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, sector: s.id }))}
                    className={`py-2 rounded-xl border text-xs font-medium ${
                      form.sector === s.id
                        ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                        : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[var(--dash-text-secondary)] mb-1.5">
                Ubicación física
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "bar", label: "Barra" },
                    { id: "kitchen", label: "Cocina" },
                    { id: "storage", label: "Almacén" },
                  ] as const
                ).map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, location: loc.id }))}
                    className={`py-2 rounded-xl border text-xs font-medium ${
                      form.location === loc.id
                        ? "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]"
                        : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
                    }`}
                  >
                    {loc.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Footer sticky */}
      <div className="sticky bottom-3 z-20 dash-panel px-4 py-3 flex items-center justify-end gap-2 shadow-lg">
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className="px-4 py-2 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]"
        >
          Descartar
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90 disabled:opacity-60"
        >
          {saving && <Loader2 size={14} className="animate-spin" />}
          {item?._id ? "Guardar cambios" : "Crear insumo"}
        </button>
      </div>
    </form>
  );
}
