import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Check,
  Clock,
  Loader2,
  Percent,
  DollarSign,
  ShoppingBag,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { getProducts } from "../../products/services/productService";
import {
  DAYS_ES,
  DAYS_OF_WEEK,
  PROMOTION_TYPE_LABELS,
  type Promotion,
  type PromotionType,
} from "../types/promotion";
import type { Product } from "../../../types/product";
import ImageFieldInput from "../../../components/shared/ImageFieldInput";

export type PromotionFormPayload = Omit<
  Promotion,
  "_id" | "createdAt" | "updatedAt" | "createdBy"
>;

interface PromotionFormModalProps {
  isOpen: boolean;
  initialPromotion: Promotion | null;
  saving: boolean;
  onClose: () => void;
  onSave: (payload: PromotionFormPayload, imageFile?: File | null) => Promise<void>;
}

const DEFAULT_FORM: PromotionFormPayload = {
  name: "",
  description: "",
  audience: "both",
  type: "PERCENT",
  value: 20,
  isActive: true,
  applicableProducts: [],
  applicableCategories: [],
  schedule: {
    daysOfWeek: [],
    startTime: "19:00",
    endTime: "22:00",
    startDate: null,
    endDate: null,
  },
};

export default function PromotionFormModal(props: PromotionFormModalProps) {
  if (!props.isOpen) return null;
  const modalKey = props.initialPromotion?._id || "new-promo";
  return <PromotionFormContent key={modalKey} {...props} />;
}

function PromotionFormContent({
  initialPromotion,
  saving,
  onClose,
  onSave,
}: PromotionFormModalProps) {
  const [name, setName] = useState(() => initialPromotion?.name || "");
  const [description, setDescription] = useState(
    () => initialPromotion?.description || ""
  );
  const [image, setImage] = useState(() => initialPromotion?.image || "");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [audience, setAudience] = useState<"web" | "app" | "both">(
    () => initialPromotion?.audience || "both"
  );
  const [type, setType] = useState<PromotionType>(
    () => initialPromotion?.type || "PERCENT"
  );
  const [value, setValue] = useState<number>(
    () => Number(initialPromotion?.value ?? DEFAULT_FORM.value)
  );
  const [isActive, setIsActive] = useState<boolean>(
    () => initialPromotion?.isActive ?? true
  );
  const [categoriesInput, setCategoriesInput] = useState<string>(() =>
    (initialPromotion?.applicableCategories || []).join(", ")
  );
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>(() =>
    (initialPromotion?.applicableProducts || []).map((p) =>
      typeof p === "string" ? p : p._id
    )
  );
  const [daysOfWeek, setDaysOfWeek] = useState<string[]>(
    () => initialPromotion?.schedule?.daysOfWeek || []
  );
  const [startTime, setStartTime] = useState(
    () => initialPromotion?.schedule?.startTime || ""
  );
  const [endTime, setEndTime] = useState(
    () => initialPromotion?.schedule?.endTime || ""
  );
  const [startDate, setStartDate] = useState(() =>
    initialPromotion?.schedule?.startDate
      ? String(initialPromotion.schedule.startDate).slice(0, 10)
      : ""
  );
  const [endDate, setEndDate] = useState(() =>
    initialPromotion?.schedule?.endDate
      ? String(initialPromotion.schedule.endDate).slice(0, 10)
      : ""
  );
  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getProducts()
      .then((list) => {
        if (!cancelled && Array.isArray(list)) setCatalogProducts(list);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [saving, onClose]);

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    for (const p of catalogProducts) {
      if (p.category?.trim()) set.add(p.category.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "es"));
  }, [catalogProducts]);

  const parsedCategories = useMemo(
    () =>
      categoriesInput
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean),
    [categoriesInput]
  );

  const toggleCategoryChip = (cat: string) => {
    const exists = parsedCategories.some(
      (c) => c.toLowerCase() === cat.toLowerCase()
    );
    const next = exists
      ? parsedCategories.filter((c) => c.toLowerCase() !== cat.toLowerCase())
      : [...parsedCategories, cat];
    setCategoriesInput(next.join(", "));
  };

  const toggleDay = (day: string) => {
    setDaysOfWeek((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const toggleProduct = (pid: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(pid) ? prev.filter((id) => id !== pid) : [...prev, pid]
    );
  };

  // Vista previa real
  const sampleBase = 6000;
  const previewPrice =
    type === "PERCENT"
      ? Math.max(0, Math.round(sampleBase * (1 - (value || 0) / 100)))
      : type === "FLAT"
        ? Math.max(0, sampleBase - (value || 0))
        : sampleBase;

  const previewBadge =
    type === "PERCENT"
      ? `-${value}%`
      : type === "FLAT"
        ? `-$${Number(value || 0).toLocaleString("es-AR")}`
        : type === "2X1"
          ? "2×1"
          : "Promo";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim()) {
      setFormError("Ingresa un nombre para la promoción.");
      return;
    }
    if ((type === "PERCENT" || type === "FLAT") && (!value || value <= 0)) {
      setFormError("El valor de descuento debe ser mayor a 0.");
      return;
    }
    if (type === "PERCENT" && value > 100) {
      setFormError("El porcentaje no puede superar 100%.");
      return;
    }

    try {
      await onSave({
        name: name.trim(),
        description: description.trim() || undefined,
        image: image.trim(),
        audience,
        type,
        value: type === "2X1" ? 2 : Number(value || 0),
        isActive,
        applicableCategories: parsedCategories,
        applicableProducts: selectedProductIds,
        schedule: {
          daysOfWeek,
          startTime: startTime || undefined,
          endTime: endTime || undefined,
          startDate: startDate ? new Date(`${startDate}T00:00:00`).toISOString() : null,
          endDate: endDate ? new Date(`${endDate}T23:59:59`).toISOString() : null,
        },
      }, imageFile);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "No se pudo guardar la promoción.");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="promo-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--dash-border)] shrink-0">
          <div>
            <h2
              id="promo-modal-title"
              className="text-base font-semibold text-[var(--dash-text)]"
            >
              {initialPromotion ? "Editar promoción" : "Nueva promoción"}
            </h2>
            <p className="text-xs text-[var(--dash-text-muted)]">
              Configura beneficio, vigencia horaria y alcance en Carta Web y App Móvil.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Cerrar modal"
            className="p-1.5 rounded-lg text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-surface-subtle)]"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form
          id="promotion-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-5"
        >
          <div className="lg:col-span-7 space-y-4">
            {formError && (
              <div className="rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] px-3.5 py-2.5 text-xs font-medium text-[var(--dash-danger-text)]">
                {formError}
              </div>
            )}

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--dash-text-secondary)]">
                Nombre de la promoción *
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Happy Hour Cócteles Clásicos"
                className="w-full h-10 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-sm text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:outline-none focus:border-[var(--dash-gold-border)]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--dash-text-secondary)]">
                Descripción visible para el cliente
              </span>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ej. 20% off en todos los clásicos de 19 a 22 hs."
                className="w-full p-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-sm text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:outline-none focus:border-[var(--dash-gold-border)] resize-none"
              />
            </label>

            <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3.5">
              <ImageFieldInput
                label="Imagen de la promoción (opcional)"
                value={image}
                file={imageFile}
                aspectClass="aspect-[16/9]"
                helperText="PNG, JPG o WebP hasta 8 MB, o pega una URL directa."
                onChangeFile={(file) => setImageFile(file)}
                onChangeUrl={(url) => setImage(url)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[var(--dash-text-secondary)]">
                  Mecánica
                </span>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as PromotionType)}
                  className="w-full h-10 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-sm text-[var(--dash-text)] focus:outline-none focus:border-[var(--dash-gold-border)]"
                >
                  {(Object.keys(PROMOTION_TYPE_LABELS) as PromotionType[]).map((t) => (
                    <option key={t} value={t}>
                      {PROMOTION_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </label>

              {type !== "2X1" && (
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[var(--dash-text-secondary)]">
                    {type === "PERCENT" ? "Porcentaje (%)" : "Descuento ($)"}
                  </span>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)]">
                      {type === "PERCENT" ? <Percent size={14} /> : <DollarSign size={14} />}
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={type === "PERCENT" ? 100 : undefined}
                      value={value}
                      onChange={(e) => setValue(Number(e.target.value))}
                      className="w-full h-10 pl-9 pr-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-sm text-[var(--dash-text)] focus:outline-none focus:border-[var(--dash-gold-border)] dash-tabular"
                    />
                  </div>
                </label>
              )}
            </div>

            {/* Canal de publicación */}
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[var(--dash-text-secondary)]">
                Canal de publicación
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "both", label: "Web + App" },
                    { id: "web", label: "Solo Carta Web" },
                    { id: "app", label: "Solo App Móvil" },
                  ] as const
                ).map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setAudience(ch.id)}
                    className={`py-2 px-3 rounded-xl border text-xs font-medium transition-colors ${
                      audience === ch.id
                        ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                        : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                    }`}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Categorías aplicables */}
            <div className="space-y-2">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[var(--dash-text-secondary)]">
                  Categorías aplicables (vacío + sin productos = aplica a toda la carta)
                </span>
                <input
                  type="text"
                  value={categoriesInput}
                  onChange={(e) => setCategoriesInput(e.target.value)}
                  placeholder="Ej. Cócteles Clásicos, Gin, Cervezas"
                  className="w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:outline-none focus:border-[var(--dash-gold-border)]"
                />
              </label>
              {availableCategories.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {availableCategories.map((cat) => {
                    const active = parsedCategories.some(
                      (c) => c.toLowerCase() === cat.toLowerCase()
                    );
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => toggleCategoryChip(cat)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                          active
                            ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                            : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                        }`}
                      >
                        <Tag size={10} />
                        {cat}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Productos específicos opcionales */}
            {catalogProducts.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-[var(--dash-text-secondary)]">
                  Productos específicos (opcional · {selectedProductIds.length} elegidos)
                </span>
                <div className="max-h-28 overflow-y-auto dash-scrollbar rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-2 flex flex-wrap gap-1.5">
                  {catalogProducts.map((p) => {
                    const id = p._id || "";
                    const active = selectedProductIds.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleProduct(id)}
                        className={`px-2 py-1 rounded-md text-[11px] border transition-colors ${
                          active
                            ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                            : "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                        }`}
                      >
                        {p.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Horario y días */}
            <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3.5 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--dash-text)]">
                <Clock size={14} className="text-[var(--dash-gold-text)]" />
                Horarios y vigencia
              </div>

              <div className="flex flex-wrap gap-1.5">
                {DAYS_OF_WEEK.map((day) => {
                  const active = daysOfWeek.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                        active
                          ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                          : "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-muted)]"
                      }`}
                    >
                      {(DAYS_ES[day] || day).slice(0, 3)}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <label className="block space-y-1">
                  <span className="text-[11px] text-[var(--dash-text-muted)]">Desde hora</span>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full h-9 px-2 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs text-[var(--dash-text)] dash-tabular"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-[var(--dash-text-muted)]">Hasta hora</span>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full h-9 px-2 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs text-[var(--dash-text)] dash-tabular"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-[var(--dash-text-muted)]">Fecha inicio</span>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full h-9 px-2 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs text-[var(--dash-text)] dash-tabular"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] text-[var(--dash-text-muted)]">Fecha fin</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full h-9 px-2 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs text-[var(--dash-text)] dash-tabular"
                  />
                </label>
              </div>
            </div>

            {/* Estado activo */}
            <label className="flex items-center justify-between gap-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 cursor-pointer">
              <div>
                <p className="text-xs font-semibold text-[var(--dash-text)]">
                  Habilitar inmediatamente
                </p>
                <p className="text-[11px] text-[var(--dash-text-muted)]">
                  Se publicará en vivo según la vigencia configurada.
                </p>
              </div>
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 accent-[var(--dash-gold)]"
              />
            </label>
          </div>

          {/* Vista previa en vivo del cliente */}
          <div className="lg:col-span-5 space-y-3">
            <div className="rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-4 space-y-4 sticky top-0">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--dash-text)]">
                  Vista previa en Carta y App
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]">
                  Tiempo real
                </span>
              </div>

              <div className="rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] px-3 py-2 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--dash-text)] truncate">
                  <Sparkles size={13} className="text-[var(--dash-gold-text)] shrink-0" />
                  {name.trim() || "Promoción destacada"}
                </span>
                <span className="text-xs font-bold text-[var(--dash-gold-text)] shrink-0 dash-tabular">
                  {previewBadge}
                </span>
              </div>

              <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface)] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-[var(--dash-text-muted)]">
                    Ejemplo de producto
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)] dash-tabular">
                    {previewBadge}
                  </span>
                </div>

                <div>
                  <p className="text-sm font-semibold text-[var(--dash-text)]">
                    Gin Tonic de Autor
                  </p>
                  <p className="text-xs text-[var(--dash-text-muted)]">
                    {description.trim() || "Visible en carta digital QR y aplicación móvil"}
                  </p>
                </div>

                <div className="flex items-baseline gap-2 pt-2 border-t border-[var(--dash-border)]">
                  <span className="text-lg font-bold text-[var(--dash-gold-text)] dash-tabular">
                    ${previewPrice.toLocaleString("es-AR")}
                  </span>
                  {previewPrice < sampleBase && (
                    <span className="text-xs text-[var(--dash-text-muted)] line-through dash-tabular">
                      ${sampleBase.toLocaleString("es-AR")}
                    </span>
                  )}
                  {type === "2X1" && (
                    <span className="text-xs text-[var(--dash-success-text)] font-medium">
                      2 unidades al precio de 1
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[var(--dash-text-muted)]">
                <span className="inline-flex items-center gap-1">
                  <ShoppingBag size={12} />
                  {audience === "both" ? "Web + App" : audience === "web" ? "Solo Web" : "Solo App"}
                </span>
                <span className="inline-flex items-center gap-1 text-[var(--dash-success-text)]">
                  <Check size={12} />
                  Aplica en comandas nuevas
                </span>
              </div>
            </div>
          </div>
        </form>

        {/* Footer sticky garantizado sin recorte */}
        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] shrink-0">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="promotion-form"
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90 disabled:opacity-50"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            {initialPromotion ? "Guardar cambios" : "Guardar promoción"}
          </button>
        </div>
      </div>
    </div>
  );
}
