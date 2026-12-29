import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  DollarSign,
  Image as ImageIcon,
  Loader2,
  Star,
  Tag,
  Trash2,
  Upload,
  UtensilsCrossed,
  Wine,
  X,
} from "lucide-react";
import type { Product } from "../../../types/product";
import {
  computeProductMargin,
  formatProductPrice,
  getMarginToneClass,
} from "../utils/productFormatters";

const EMPTY_FORM: Product = {
  name: "",
  description: "",
  price: 0,
  cost: 0,
  category: "",
  subcategory: "",
  type: "drink",
  drinkStyle: "classic",
  image: "",
  available: true,
  featured: false,
  tags: [],
  dietaryRestrictions: [],
  preparationTime: 5,
};

const DIETARY_OPTIONS: {
  value: Product["dietaryRestrictions"][number];
  label: string;
}[] = [
  { value: "vegan", label: "Vegano" },
  { value: "vegetarian", label: "Vegetariano" },
  { value: "gluten-free", label: "Sin gluten" },
  { value: "dairy-free", label: "Sin lácteos" },
  { value: "nut-free", label: "Sin frutos secos" },
  { value: "sugar-free", label: "Sin azúcar" },
];

const PREP_PRESETS = [3, 5, 10, 15];

interface FieldErrors {
  name?: string;
  price?: string;
  cost?: string;
  preparationTime?: string;
}

interface ProductFormProps {
  product?: Product | null;
  onSave: (product: Product, imageFile?: File | null) => Promise<void>;
  onClose: () => void;
  categoryNames?: string[];
  globalMultiplier?: number;
}

function inputCls(hasError?: boolean) {
  return `w-full rounded-xl px-3 py-2 text-xs text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] bg-[var(--dash-surface-subtle)] border outline-none transition-colors ${
    hasError
      ? "border-[var(--dash-danger-border)] focus:border-[var(--dash-danger)]"
      : "border-[var(--dash-border)] focus:border-[var(--dash-gold-border)]"
  }`;
}

export default function ProductForm({
  product,
  onSave,
  onClose,
  categoryNames = [],
  globalMultiplier = 1,
}: ProductFormProps) {
  const [formData, setFormData] = useState<Product>(() =>
    product
      ? {
          ...EMPTY_FORM,
          ...product,
          tags: Array.isArray(product.tags) ? [...product.tags] : [],
          dietaryRestrictions: Array.isArray(product.dietaryRestrictions)
            ? [...product.dietaryRestrictions]
            : [],
        }
      : { ...EMPTY_FORM }
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>(product?.image || "");
  const [tagInput, setTagInput] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    return () => {
      if (imagePreview.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const handleImagePick = (file: File | null) => {
    if (!file) return;
    if (imagePreview.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    if (imagePreview.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreview);
    }
    setImageFile(null);
    setImagePreview("");
    setFormData((prev) => ({ ...prev, image: "" }));
  };

  const toggleDietary = (value: Product["dietaryRestrictions"][number]) => {
    setFormData((prev) => {
      const exists = prev.dietaryRestrictions.includes(value);
      return {
        ...prev,
        dietaryRestrictions: exists
          ? prev.dietaryRestrictions.filter((d) => d !== value)
          : [...prev.dietaryRestrictions, value],
      };
    });
  };

  const addTag = () => {
    const clean = tagInput.trim().toLowerCase();
    if (!clean || formData.tags.includes(clean)) {
      setTagInput("");
      return;
    }
    setFormData((prev) => ({ ...prev, tags: [...prev.tags, clean] }));
    setTagInput("");
  };

  const validate = (): boolean => {
    const errs: FieldErrors = {};
    if (!formData.name.trim()) errs.name = "Ingresa el nombre del producto";
    if (!Number.isFinite(formData.price) || formData.price <= 0) {
      errs.price = "El precio debe ser mayor a 0";
    }
    if (!Number.isFinite(formData.cost) || formData.cost < 0) {
      errs.cost = "El costo no puede ser negativo";
    }
    if (!Number.isFinite(formData.preparationTime) || formData.preparationTime < 0) {
      errs.preparationTime = "Tiempo inválido";
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;
    setSaving(true);
    try {
      await onSave(
        {
          ...formData,
          name: formData.name.trim(),
          category: formData.category.trim(),
          subcategory: formData.subcategory?.trim() || "",
          description: formData.description.trim(),
        },
        imageFile
      );
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "No se pudo guardar el producto"
      );
    } finally {
      setSaving(false);
    }
  };

  const margin = computeProductMargin(formData.price, formData.cost);
  const netProfit = (Number(formData.price) || 0) - (Number(formData.cost) || 0);
  const dynamicPreview =
    globalMultiplier !== 1
      ? Math.round((Number(formData.price) || 0) * globalMultiplier)
      : null;

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pb-24">
      {/* Cabecera */}
      <div className="dash-panel p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Volver al catálogo"
            className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] shrink-0"
          >
            <ArrowLeft size={15} />
          </button>
          <div className="min-w-0">
            <h1 className="text-base font-semibold text-[var(--dash-text)] truncate">
              {product?._id ? `Editar: ${product.name}` : "Nuevo producto"}
            </h1>
            <p className="text-xs text-[var(--dash-text-muted)]">
              Configura identidad, precios, rentabilidad y visibilidad en carta.
            </p>
          </div>
        </div>

        {/* Switch de visibilidad superior */}
        <button
          type="button"
          role="switch"
          aria-checked={formData.available}
          onClick={() =>
            setFormData((prev) => ({ ...prev, available: !prev.available }))
          }
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs font-medium text-[var(--dash-text)] self-start sm:self-auto"
        >
          <span
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
              formData.available
                ? "border-[var(--dash-success-border)] bg-[var(--dash-success)]"
                : "border-[var(--dash-border)] bg-[var(--dash-surface)]"
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                formData.available ? "translate-x-[18px]" : "translate-x-[2px]"
              }`}
            />
          </span>
          <span>{formData.available ? "Visible en carta" : "Oculto"}</span>
        </button>
      </div>

      {submitError && (
        <div
          role="alert"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-xs font-medium text-[var(--dash-danger-text)]"
        >
          <AlertTriangle size={14} />
          {submitError}
        </div>
      )}

      {/* Layout 2 columnas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Columna izquierda: Imagen + Identidad */}
        <div className="lg:col-span-7 space-y-4">
          {/* Imagen 16:9 */}
          <section className="dash-panel p-4 space-y-3">
            <div className="flex items-center gap-2">
              <ImageIcon size={15} className="text-[var(--dash-gold-text)]" />
              <h2 className="text-xs font-semibold text-[var(--dash-text)]">
                Imagen del producto
              </h2>
            </div>

            {imagePreview ? (
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]">
                <img
                  src={imagePreview}
                  alt="Vista previa"
                  className="h-full w-full object-cover"
                />
                <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                  <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-[var(--dash-surface)]/95 border border-[var(--dash-border)] text-[var(--dash-text)] hover:border-[var(--dash-gold-border)]">
                    <Upload size={12} />
                    Cambiar
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) =>
                        handleImagePick(e.target.files?.[0] || null)
                      }
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    aria-label="Quitar imagen"
                    className="p-1.5 rounded-lg bg-[var(--dash-surface)]/95 border border-[var(--dash-danger-border)] text-[var(--dash-danger-text)]"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center gap-2 aspect-[16/7] rounded-xl border border-dashed border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] cursor-pointer hover:border-[var(--dash-gold-border)] transition-colors text-center p-4">
                <Upload size={20} className="text-[var(--dash-text-muted)]" />
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-[var(--dash-text)]">
                    Subir fotografía (16:9 recomendado)
                  </p>
                  <p className="text-[11px] text-[var(--dash-text-muted)]">
                    PNG, JPG o WebP. Si no subes foto, se mostrará como tarjeta compacta.
                  </p>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => handleImagePick(e.target.files?.[0] || null)}
                />
              </label>
            )}
          </section>

          {/* Identidad */}
          <section className="dash-panel p-4 space-y-4">
            <h2 className="text-xs font-semibold text-[var(--dash-text)]">
              Identidad del producto
            </h2>

            <div>
              <label
                htmlFor="prod-name"
                className="text-xs font-medium text-[var(--dash-text-secondary)] block mb-1.5"
              >
                Nombre <span className="text-[var(--dash-danger-text)]">*</span>
              </label>
              <input
                id="prod-name"
                value={formData.name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Ej: Negroni clásico"
                maxLength={100}
                className={inputCls(Boolean(fieldErrors.name))}
              />
              {fieldErrors.name && (
                <p className="text-[11px] text-[var(--dash-danger-text)] mt-1">
                  {fieldErrors.name}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { value: "drink", label: "Bebida / Coctelería", icon: Wine },
                  { value: "food", label: "Comida / Plato", icon: UtensilsCrossed },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = formData.type === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({ ...prev, type: opt.value }))
                    }
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-medium transition-colors ${
                      active
                        ? opt.value === "drink"
                          ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                          : "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                        : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                    }`}
                  >
                    <Icon size={14} />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {formData.type === "drink" && (
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { value: "classic", label: "Clásico" },
                    { value: "author", label: "De autor" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({ ...prev, drinkStyle: opt.value }))
                    }
                    className={`py-2 rounded-xl border text-xs font-medium transition-colors ${
                      formData.drinkStyle === opt.value
                        ? "border-[var(--dash-accent-border)] bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)]"
                        : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="prod-category"
                  className="text-xs font-medium text-[var(--dash-text-secondary)] block mb-1.5"
                >
                  Categoría
                </label>
                <input
                  id="prod-category"
                  list="prod-category-list"
                  value={formData.category}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, category: e.target.value }))
                  }
                  placeholder="Ej: Coctelería clásica"
                  className={inputCls()}
                />
                <datalist id="prod-category-list">
                  {categoryNames.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>
              <div>
                <label
                  htmlFor="prod-subcategory"
                  className="text-xs font-medium text-[var(--dash-text-secondary)] block mb-1.5"
                >
                  Subcategoría
                </label>
                <input
                  id="prod-subcategory"
                  value={formData.subcategory || ""}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      subcategory: e.target.value,
                    }))
                  }
                  placeholder="Opcional"
                  className={inputCls()}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="prod-desc"
                className="text-xs font-medium text-[var(--dash-text-secondary)] block mb-1.5"
              >
                Descripción para la carta
              </label>
              <textarea
                id="prod-desc"
                value={formData.description}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                rows={3}
                maxLength={300}
                placeholder="Describe ingredientes principales y perfil de sabor..."
                className={`${inputCls()} resize-none leading-relaxed`}
              />
              <p className="text-[11px] text-[var(--dash-text-muted)] text-right mt-1 dash-tabular">
                {formData.description.length}/300
              </p>
            </div>
          </section>
        </div>

        {/* Columna derecha: Precios, Restricciones, Visualización */}
        <div className="lg:col-span-5 space-y-4">
          {/* Precios y rentabilidad */}
          <section className="dash-panel p-4 space-y-4">
            <div className="flex items-center gap-2">
              <DollarSign size={15} className="text-[var(--dash-gold-text)]" />
              <h2 className="text-xs font-semibold text-[var(--dash-text)]">
                Precios y rentabilidad
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="prod-price"
                  className="text-xs font-medium text-[var(--dash-text-secondary)] block mb-1.5"
                >
                  Precio base ($)
                </label>
                <input
                  id="prod-price"
                  type="number"
                  min={0}
                  step="any"
                  value={formData.price}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      price: Number(e.target.value),
                    }))
                  }
                  className={`${inputCls(Boolean(fieldErrors.price))} dash-tabular font-semibold`}
                />
                {fieldErrors.price && (
                  <p className="text-[11px] text-[var(--dash-danger-text)] mt-1">
                    {fieldErrors.price}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="prod-cost"
                  className="text-xs font-medium text-[var(--dash-text-secondary)] block mb-1.5"
                >
                  Costo ($)
                </label>
                <input
                  id="prod-cost"
                  type="number"
                  min={0}
                  step="any"
                  value={formData.cost}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      cost: Number(e.target.value),
                    }))
                  }
                  className={`${inputCls(Boolean(fieldErrors.cost))} dash-tabular`}
                />
              </div>
            </div>

            <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 grid grid-cols-2 gap-3">
              <div>
                <p className="text-[11px] text-[var(--dash-text-muted)]">
                  Margen real
                </p>
                <p
                  className={`text-lg font-bold dash-tabular ${getMarginToneClass(
                    margin
                  )}`}
                >
                  {margin !== null ? `${margin}%` : "Sin costo"}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[var(--dash-text-muted)]">
                  Ganancia / u.
                </p>
                <p className="text-lg font-bold text-[var(--dash-text)] dash-tabular">
                  {formatProductPrice(netProfit)}
                </p>
              </div>
            </div>

            {dynamicPreview !== null && (
              <div className="rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] px-3 py-2 text-xs text-[var(--dash-gold-text)] flex items-center justify-between">
                <span>Con multiplicador actual ({globalMultiplier.toFixed(2)}×)</span>
                <span className="font-bold dash-tabular">
                  {formatProductPrice(dynamicPreview)}
                </span>
              </div>
            )}

            {/* Tiempo de preparación */}
            <div className="space-y-2 pt-2 border-t border-[var(--dash-border)]">
              <label
                htmlFor="prod-prep"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--dash-text-secondary)]"
              >
                <Clock size={13} />
                Tiempo estimado (min)
              </label>
              <div className="flex items-center gap-1.5">
                {PREP_PRESETS.map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() =>
                      setFormData((prev) => ({ ...prev, preparationTime: min }))
                    }
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border dash-tabular ${
                      formData.preparationTime === min
                        ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                        : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
                    }`}
                  >
                    {min}m
                  </button>
                ))}
                <input
                  id="prod-prep"
                  type="number"
                  min={0}
                  value={formData.preparationTime}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      preparationTime: Number(e.target.value),
                    }))
                  }
                  className="w-20 h-8 px-2 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] dash-tabular"
                />
              </div>
            </div>
          </section>

          {/* Restricciones dietéticas */}
          <section className="dash-panel p-4 space-y-3">
            <h2 className="text-xs font-semibold text-[var(--dash-text)]">
              Restricciones dietéticas
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {DIETARY_OPTIONS.map((opt) => {
                const active = formData.dietaryRestrictions.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggleDietary(opt.value)}
                    className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                      active
                        ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                        : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Etiquetas y destacado */}
          <section className="dash-panel p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Tag size={14} className="text-[var(--dash-accent-text)]" />
                <h2 className="text-xs font-semibold text-[var(--dash-text)]">
                  Visualización y etiquetas
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  setFormData((prev) => ({ ...prev, featured: !prev.featured }))
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                  formData.featured
                    ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                    : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
                }`}
              >
                <Star
                  size={11}
                  className={formData.featured ? "fill-current" : ""}
                />
                {formData.featured ? "Destacado" : "Destacar"}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTag();
                  }
                }}
                placeholder="Agregar etiqueta y presionar Enter"
                className={inputCls()}
              />
              <button
                type="button"
                onClick={addTag}
                className="h-8 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs font-medium text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] shrink-0"
              >
                Sumar
              </button>
            </div>

            {formData.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {formData.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]"
                  >
                    {tag}
                    <button
                      type="button"
                      aria-label={`Quitar ${tag}`}
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          tags: prev.tags.filter((t) => t !== tag),
                        }))
                      }
                      className="text-[var(--dash-text-muted)] hover:text-[var(--dash-danger-text)]"
                    >
                      <X size={11} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Footer sticky */}
      <div className="sticky bottom-3 z-20 dash-panel px-4 py-3 flex items-center justify-end gap-2 shadow-lg">
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className="px-4 py-2 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
        >
          Descartar
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90 disabled:opacity-60"
        >
          {saving && <Loader2 size={14} className="animate-spin" />}
          {product?._id ? "Guardar cambios" : "Crear producto"}
        </button>
      </div>
    </form>
  );
}
