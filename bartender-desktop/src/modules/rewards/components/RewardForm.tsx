import { useEffect, useState } from "react";
import {
  AlertCircle,
  Calendar,
  Coins,
  Image as ImageIcon,
  Loader2,
  Package,
  Save,
  Sparkles,
  X,
} from "lucide-react";
import type { LinkedProduct, Reward, RewardCategory } from "../types/reward";
import { getProducts } from "../../products/services/productService";
import type { Product } from "../../../types/product";
import { extractApiErrorMessage } from "../../../utils/apiError";

interface RewardFormProps {
  reward?: Reward | null;
  onSave: (data: Partial<Reward>) => Promise<void>;
  onClose: () => void;
}

const CATEGORIES: { value: RewardCategory; label: string }[] = [
  { value: "drink", label: "Bebida / Cóctel" },
  { value: "food", label: "Cocina / Plato" },
  { value: "discount", label: "Descuento en cuenta" },
  { value: "experience", label: "Experiencia VIP" },
];

const DEFAULT_FORM: Partial<Reward> = {
  name: "",
  description: "",
  pointsCost: 100,
  category: "drink",
  stock: -1,
  active: true,
  discountPercent: 0,
  image: "",
  validFrom: null,
  validUntil: null,
  product: null,
};

export default function RewardForm({ reward, onSave, onClose }: RewardFormProps) {
  const [form, setForm] = useState<Partial<Reward>>(DEFAULT_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [availableProducts, setAvailableProducts] = useState<Product[]>([]);
  const [isUnlimitedStock, setIsUnlimitedStock] = useState(true);

  useEffect(() => {
    getProducts()
      .then((data) => setAvailableProducts(Array.isArray(data) ? data : []))
      .catch(() => { });
  }, []);

  useEffect(() => {
    setSubmitError(null);
    setErrors({});
    if (reward) {
      setForm({
        name: reward.name ?? "",
        description: reward.description ?? "",
        pointsCost: reward.pointsCost ?? 100,
        category: reward.category ?? "drink",
        stock: reward.stock ?? -1,
        active: reward.active ?? true,
        discountPercent: reward.discountPercent ?? 0,
        image: reward.image ?? "",
        validFrom: reward.validFrom ? reward.validFrom.split("T")[0] : "",
        validUntil: reward.validUntil ? reward.validUntil.split("T")[0] : "",
        product: reward.product ?? null,
      });
      setIsUnlimitedStock(reward.stock === -1);
    } else {
      setForm(DEFAULT_FORM);
      setIsUnlimitedStock(true);
    }
  }, [reward]);

  const set = <K extends keyof Reward>(key: K, value: Reward[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleProductSelect = (productId: string) => {
    if (!productId) {
      set("product", null);
      return;
    }
    const found = availableProducts.find((p) => p._id === productId);
    if (!found) return;
    set("product", found as unknown as LinkedProduct);
    if (!form.name) set("name", found.name);
    if (found.type === "drink" || found.type === "food") set("category", found.type);
    if (found.image && !form.image) set("image", found.image);
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!form.name?.trim()) next.name = "El nombre es obligatorio.";
    if (!form.pointsCost || form.pointsCost < 1) next.pointsCost = "Debe ser al menos 1 punto.";
    if (form.category === "discount") {
      const pct = Number(form.discountPercent || 0);
      if (pct < 1 || pct > 100) next.discountPercent = "Entre 1% y 100%.";
    }
    if (!isUnlimitedStock && (form.stock === undefined || form.stock < 0)) {
      next.stock = "Debe ser 0 o mayor.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    const payload: Partial<Reward> = {
      ...form,
      name: form.name?.trim(),
      description: form.description?.trim() || "",
      discountPercent: form.category === "discount" ? Number(form.discountPercent || 0) : 0,
      stock: isUnlimitedStock ? -1 : Number(form.stock),
      product: form.product
        ? ((typeof form.product === "object" ? form.product._id : form.product) as unknown as LinkedProduct)
        : null,
      validFrom: form.validFrom ? new Date(form.validFrom).toISOString() : null,
      validUntil: form.validUntil ? new Date(form.validUntil).toISOString() : null,
    };

    setSaving(true);
    try {
      await onSave(payload);
    } catch (err) {
      setSubmitError(extractApiErrorMessage(err, "No se pudo guardar la recompensa."));
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    "w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] focus:outline-none focus:border-[var(--dash-gold-border)]";

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[1px]"
    >
      <form
        onSubmit={handleSubmit}
        className="dash-panel w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
      >
        <div className="px-5 py-4 border-b border-[var(--dash-border)] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]">
              <Sparkles size={16} />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-[var(--dash-text)]">
                {reward ? "Editar recompensa" : "Nueva recompensa"}
              </h2>
              <p className="text-[11px] text-[var(--dash-text-muted)]">
                Visible y canjeable desde la app móvil de clientes.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
          >
            <X size={15} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs dash-scrollbar">
          {submitError && (
            <div
              role="alert"
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]"
            >
              <AlertCircle size={14} className="shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {form.category !== "discount" && (
            <div className="p-3.5 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] space-y-1.5">
              <label className="text-[11px] font-medium text-[var(--dash-gold-text)] inline-flex items-center gap-1.5">
                <Package size={13} />
                Vincular a producto de la carta (opcional)
              </label>
              <select
                value={
                  form.product
                    ? typeof form.product === "object"
                      ? form.product._id
                      : String(form.product)
                    : ""
                }
                onChange={(e) => handleProductSelect(e.target.value)}
                className={inputCls}
              >
                <option value="">Sin vínculo (premio genérico)</option>
                {availableProducts.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} {p.price ? `($${p.price})` : ""} [{p.type === "drink" ? "Bebida" : "Cocina"}]
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-[var(--dash-text-secondary)] mb-1">
                Nombre *
              </label>
              <input
                type="text"
                value={form.name ?? ""}
                onChange={(e) => set("name", e.target.value)}
                placeholder="Ej: Gin Tonic de cortesía"
                className={inputCls}
              />
              {errors.name && <p className="text-[10px] text-[var(--dash-danger-text)] mt-1">{errors.name}</p>}
            </div>

            <div>
              <label className="block text-[11px] text-[var(--dash-text-secondary)] mb-1">
                Categoría
              </label>
              <select
                value={form.category ?? "drink"}
                onChange={(e) => set("category", e.target.value as RewardCategory)}
                className={inputCls}
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-[var(--dash-text-secondary)] mb-1">
              Descripción y condiciones
            </label>
            <textarea
              rows={2}
              value={form.description ?? ""}
              onChange={(e) => set("description", e.target.value)}
              placeholder="Condiciones de canje o detalle del premio..."
              className="w-full p-2.5 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] resize-none focus:outline-none focus:border-[var(--dash-gold-border)]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-[var(--dash-text-secondary)] mb-1 inline-flex items-center gap-1">
                <Coins size={12} className="text-[var(--dash-gold-text)]" />
                Costo en puntos *
              </label>
              <input
                type="number"
                min={1}
                value={form.pointsCost ?? 100}
                onChange={(e) => set("pointsCost", Number(e.target.value))}
                className={`${inputCls} dash-tabular font-semibold`}
              />
              {errors.pointsCost && (
                <p className="text-[10px] text-[var(--dash-danger-text)] mt-1">{errors.pointsCost}</p>
              )}
            </div>

            {form.category === "discount" ? (
              <div>
                <label className="block text-[11px] text-[var(--dash-text-secondary)] mb-1">
                  Descuento en cuenta (%)
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={form.discountPercent || 15}
                  onChange={(e) => set("discountPercent", Number(e.target.value))}
                  className={`${inputCls} dash-tabular font-semibold`}
                />
                {errors.discountPercent && (
                  <p className="text-[10px] text-[var(--dash-danger-text)] mt-1">{errors.discountPercent}</p>
                )}
              </div>
            ) : (
              <div>
                <label className="block text-[11px] text-[var(--dash-text-secondary)] mb-1 inline-flex items-center gap-1">
                  <ImageIcon size={12} />
                  URL de imagen (opcional)
                </label>
                <input
                  type="text"
                  value={form.image ?? ""}
                  onChange={(e) => set("image", e.target.value)}
                  placeholder="https://..."
                  className={inputCls}
                />
              </div>
            )}
          </div>

          <div className="p-3.5 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[var(--dash-text)]">Cupos / stock</p>
              <p className="text-[11px] text-[var(--dash-text-muted)]">
                {isUnlimitedStock ? "Sin límite de canjes" : "Cupos limitados por campaña"}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-1.5 text-xs text-[var(--dash-text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isUnlimitedStock}
                  onChange={(e) => {
                    setIsUnlimitedStock(e.target.checked);
                    set("stock", e.target.checked ? -1 : 20);
                  }}
                />
                Ilimitado
              </label>
              {!isUnlimitedStock && (
                <input
                  type="number"
                  min={0}
                  value={form.stock === -1 ? 20 : form.stock}
                  onChange={(e) => set("stock", Number(e.target.value))}
                  className="w-20 h-8 px-2 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] text-center text-xs text-[var(--dash-text)] dash-tabular"
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-[var(--dash-text-secondary)] mb-1 inline-flex items-center gap-1">
                <Calendar size={12} />
                Válida desde (opcional)
              </label>
              <input
                type="date"
                value={form.validFrom ?? ""}
                onChange={(e) => set("validFrom", e.target.value)}
                className={`${inputCls} dash-tabular`}
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--dash-text-secondary)] mb-1 inline-flex items-center gap-1">
                <Calendar size={12} />
                Válida hasta (opcional)
              </label>
              <input
                type="date"
                value={form.validUntil ?? ""}
                onChange={(e) => set("validUntil", e.target.value)}
                className={`${inputCls} dash-tabular`}
              />
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[var(--dash-border)] flex items-center justify-between gap-2">
          <label className="inline-flex items-center gap-2 text-xs text-[var(--dash-text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={form.active !== false}
              onChange={(e) => set("active", e.target.checked)}
            />
            Visible y activa en la app
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs font-medium text-[var(--dash-text-secondary)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[var(--dash-gold)] text-[#09090b] text-xs font-semibold disabled:opacity-60"
            >
              {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
              {reward ? "Guardar cambios" : "Crear recompensa"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
