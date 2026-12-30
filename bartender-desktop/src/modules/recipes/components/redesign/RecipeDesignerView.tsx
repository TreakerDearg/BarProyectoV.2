import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Clock,
  FlaskConical,
  GitBranch,
  ListOrdered,
  Loader2,
  Plus,
  Save,
  Search,
  Trash2,
  UtensilsCrossed,
  Wine,
} from "lucide-react";
import type { Recipe } from "../../types/recipe";
import type { InventoryItem } from "../../../inventory/types/inventory";
import type { Product } from "../../../../types/product";
import {
  computeIngredientCost,
  computeRecipeMargin,
  formatNaturalName,
  formatRecipeMoney,
  formatSecondsCompact,
  getIngredientInventoryId,
  getMarginToneClass,
  getRecipeProductRefId,
  getRecipeSalePrice,
} from "../../utils/recipeViewHelpers";
import ImageFieldInput from "../../../../components/shared/ImageFieldInput";

export interface DesignerIngredientRow {
  inventoryItem: string;
  quantity: number;
  unit: "ml" | "l" | "g" | "kg" | "unit" | "oz" | "portion";
}

export interface DesignerStepRow {
  stepNumber: number;
  instruction: string;
  time: number;
}

export interface DesignerSavePayload {
  recipeId?: string;
  productMode: "existing" | "create";
  existingProductId: string;
  newProductName: string;
  newProductPrice: number;
  type: "drink" | "food";
  category: string;
  method: string;
  image: string;
  imageFile?: File | null;
  isPrimary: boolean;
  parentId?: string;
  variantName?: string;
  variantType?: "size" | "spirit" | "dietary";
  ingredients: DesignerIngredientRow[];
  steps: DesignerStepRow[];
}

interface RecipeDesignerViewProps {
  initialRecipe: Recipe | null;
  defaultType?: "drink" | "food";
  variantParent?: Recipe | null;
  variants: Recipe[];
  inventory: InventoryItem[];
  products: Product[];
  onSave: (payload: DesignerSavePayload) => Promise<void>;
  onCancel: () => void;
  onCreateVariant: (recipe: Recipe) => void;
  onSelectRecipe: (recipe: Recipe) => void;
}

const UNITS: DesignerIngredientRow["unit"][] = [
  "ml",
  "l",
  "g",
  "kg",
  "unit",
  "oz",
  "portion",
];

function inputCls() {
  return "w-full rounded-xl px-3 py-2 text-xs text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] bg-[var(--dash-surface-subtle)] border border-[var(--dash-border)] focus:outline-none focus:border-[var(--dash-gold-border)]";
}

export default function RecipeDesignerView({
  initialRecipe,
  defaultType = "drink",
  variantParent = null,
  variants,
  inventory,
  products,
  onSave,
  onCancel,
  onCreateVariant,
  onSelectRecipe,
}: RecipeDesignerViewProps) {
  const inventoryMap = useMemo(() => {
    const map = new Map<string, InventoryItem>();
    for (const i of inventory) {
      if (i._id) map.set(String(i._id), i);
    }
    return map;
  }, [inventory]);

  const productsById = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of products) {
      if (p._id) map.set(String(p._id), p);
    }
    return map;
  }, [products]);

  const isEditing = Boolean(initialRecipe?._id);
  const isCreatingVariant = Boolean(variantParent?._id && !isEditing);

  const [productMode, setProductMode] = useState<"existing" | "create">(
    isEditing || isCreatingVariant ? "existing" : "create"
  );
  const [existingProductId, setExistingProductId] = useState<string>(
    initialRecipe
      ? getRecipeProductRefId(initialRecipe)
      : variantParent
        ? getRecipeProductRefId(variantParent)
        : ""
  );
  const [newProductName, setNewProductName] = useState<string>("");
  const [newProductPrice, setNewProductPrice] = useState<number>(
    initialRecipe ? getRecipeSalePrice(initialRecipe, productsById) : 0
  );
  const [type, setType] = useState<"drink" | "food">(
    initialRecipe?.type || variantParent?.type || defaultType
  );
  const [category, setCategory] = useState<string>(
    initialRecipe?.category || variantParent?.category || (defaultType === "food" ? "platos principales" : "coctelería clásica")
  );
  const [method, setMethod] = useState<string>(
    initialRecipe?.method || variantParent?.method || ""
  );
  const [image, setImage] = useState<string>(initialRecipe?.image || "");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [variantName, setVariantName] = useState<string>(
    initialRecipe?.variantName || ""
  );
  const [variantType, setVariantType] = useState<"size" | "spirit" | "dietary">(
    initialRecipe?.variantType || "size"
  );

  const [ingredients, setIngredients] = useState<DesignerIngredientRow[]>(() => {
    const src = initialRecipe?.ingredients ?? variantParent?.ingredients ?? [];
    return src.map((ing) => ({
      inventoryItem: getIngredientInventoryId(ing),
      quantity: Number(ing.quantity ?? 0),
      unit: (ing.unit as DesignerIngredientRow["unit"]) || "ml",
    }));
  });

  const [steps, setSteps] = useState<DesignerStepRow[]>(() => {
    const src = initialRecipe?.steps ?? variantParent?.steps ?? [];
    if (src.length === 0) return [{ stepNumber: 1, instruction: "", time: 30 }];
    return src.map((s, i) => ({
      stepNumber: s.stepNumber || i + 1,
      instruction: s.instruction || "",
      time: Number(s.time ?? 30),
    }));
  });

  const [invSearch, setInvSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredInventory = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    if (!q) return [];
    return inventory
      .filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          (i.category || "").toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [inventory, invSearch]);

  const totalCost = useMemo(
    () =>
      ingredients.reduce(
        (sum, ing) => sum + computeIngredientCost(ing, inventoryMap),
        0
      ),
    [ingredients, inventoryMap]
  );

  const activeSalePrice =
    productMode === "existing"
      ? Number(productsById.get(existingProductId)?.price ?? newProductPrice ?? 0)
      : Number(newProductPrice || 0);

  const { marginPct, profit } = computeRecipeMargin(totalCost, activeSalePrice);
  const totalSeconds = steps.reduce((sum, s) => sum + Number(s.time || 0), 0);

  const addIngredient = (invItem: InventoryItem) => {
    if (!invItem._id) return;
    const id = String(invItem._id);
    if (ingredients.some((i) => i.inventoryItem === id)) {
      setInvSearch("");
      return;
    }
    setIngredients((prev) => [
      ...prev,
      {
        inventoryItem: id,
        quantity: invItem.unit === "ml" || invItem.unit === "g" ? 30 : 1,
        unit: (invItem.unit as DesignerIngredientRow["unit"]) || "unit",
      },
    ]);
    setInvSearch("");
  };

  const updateIngredient = (
    idx: number,
    patch: Partial<DesignerIngredientRow>
  ) => {
    setIngredients((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, ...patch } : row))
    );
  };

  const moveStep = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= steps.length) return;
    setSteps((prev) => {
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next.map((s, i) => ({ ...s, stepNumber: i + 1 }));
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (productMode === "create" && !newProductName.trim()) {
      setError("Ingresa el nombre del nuevo producto para la carta.");
      return;
    }
    if (productMode === "create" && newProductPrice <= 0) {
      setError("El precio de venta POS debe ser mayor a 0.");
      return;
    }
    if (productMode === "existing" && !existingProductId) {
      setError("Selecciona un producto existente de la carta.");
      return;
    }
    if (ingredients.length === 0) {
      setError("Agrega al menos un insumo del inventario a la matriz.");
      return;
    }
    if (isCreatingVariant && !variantName.trim()) {
      setError("Ingresa un nombre para identificar la variante.");
      return;
    }

    setSaving(true);
    try {
      await onSave({
        recipeId: initialRecipe?._id,
        productMode,
        existingProductId,
        newProductName: newProductName.trim(),
        newProductPrice,
        type,
        category: category.trim().toLowerCase() || "general",
        method: method.trim(),
        image: image.trim(),
        imageFile,
        isPrimary: isCreatingVariant ? false : initialRecipe?.isPrimary !== false,
        parentId: isCreatingVariant
          ? variantParent?._id
          : initialRecipe?.parentId,
        variantName: variantName.trim() || undefined,
        variantType: isCreatingVariant || !initialRecipe?.isPrimary ? variantType : undefined,
        ingredients,
        steps: steps
          .filter((s) => s.instruction.trim())
          .map((s, i) => ({ ...s, stepNumber: i + 1 })),
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo guardar la receta"
      );
    } finally {
      setSaving(false);
    }
  };

  const linkedProduct = existingProductId
    ? productsById.get(existingProductId)
    : undefined;

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pb-24">
      {/* Header estilo Obsidian Kitchen */}
      <div className="dash-panel p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onCancel}
            aria-label="Volver a biblioteca"
            className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] shrink-0"
          >
            <ArrowLeft size={15} />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-semibold text-[var(--dash-text)] truncate">
                {isCreatingVariant
                  ? `Nueva variante de ${formatNaturalName(
                      typeof variantParent?.product === "object"
                        ? variantParent.product.name
                        : variantParent?.name
                    )}`
                  : isEditing
                    ? formatNaturalName(linkedProduct?.name || initialRecipe?.name || "Receta")
                    : "Nueva ficha técnica"}
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]">
                {isCreatingVariant || initialRecipe?.isPrimary === false
                  ? "Variante"
                  : "Estándar"}
              </span>
            </div>
            <p className="text-xs text-[var(--dash-text-muted)] mt-0.5">
              Diseñador de composición conectado al costo real del inventario.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start lg:self-auto">
          <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] px-3.5 py-1.5 text-right">
            <p className="text-[10px] text-[var(--dash-text-muted)]">
              Costo calculado / unidad
            </p>
            <p className="text-lg font-bold text-[var(--dash-success-text)] dash-tabular leading-tight">
              {formatRecipeMoney(totalCost)}
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-xs font-medium text-[var(--dash-danger-text)]"
        >
          <AlertTriangle size={14} />
          {error}
        </div>
      )}

      {/* Layout 2 columnas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Columna izquierda: Matriz de composición + Protocolo */}
        <div className="lg:col-span-8 space-y-4">
          {/* Matriz de composición */}
          <section className="dash-panel p-4 space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <FlaskConical size={15} className="text-[var(--dash-gold-text)]" />
                <h3 className="text-xs font-semibold text-[var(--dash-text)]">
                  Matriz de composición ({ingredients.length})
                </h3>
              </div>

              <div className="relative w-full sm:w-72">
                <Search
                  size={13}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)]"
                />
                <input
                  type="text"
                  value={invSearch}
                  onChange={(e) => setInvSearch(e.target.value)}
                  placeholder="Buscar y añadir insumo del inventario..."
                  className="w-full h-8 pl-8 pr-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] focus:outline-none focus:border-[var(--dash-gold-border)]"
                />
                {filteredInventory.length > 0 && (
                  <div className="absolute left-0 right-0 top-9 z-30 dash-panel shadow-xl divide-y divide-[var(--dash-border)] overflow-hidden">
                    {filteredInventory.map((inv) => (
                      <button
                        key={inv._id}
                        type="button"
                        onClick={() => addIngredient(inv)}
                        className="w-full px-3 py-2 text-left text-xs hover:bg-[var(--dash-gold-tint)] flex items-center justify-between gap-2"
                      >
                        <span className="font-medium text-[var(--dash-text)] truncate">
                          {inv.name}
                        </span>
                        <span className="text-[11px] text-[var(--dash-text-muted)] dash-tabular shrink-0">
                          {formatRecipeMoney(inv.cost)}/{inv.unit}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {ingredients.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--dash-border)] py-8 text-center text-xs text-[var(--dash-text-muted)]">
                Usa el buscador superior para añadir insumos reales del inventario.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--dash-border)] text-[11px] text-[var(--dash-text-muted)]">
                      <th className="py-2 pr-3">Insumo</th>
                      <th className="py-2 px-2">Cantidad</th>
                      <th className="py-2 px-2">Unidad</th>
                      <th className="py-2 px-2 text-right">Subtotal</th>
                      <th className="py-2 pl-2 w-10" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--dash-border)]">
                    {ingredients.map((row, idx) => {
                      const inv = inventoryMap.get(row.inventoryItem);
                      const sub = computeIngredientCost(row, inventoryMap);
                      return (
                        <tr key={`${row.inventoryItem}-${idx}`}>
                          <td className="py-2.5 pr-3">
                            <p className="font-medium text-[var(--dash-text)]">
                              {inv?.name || "Insumo"}
                            </p>
                            <p className="text-[10px] text-[var(--dash-text-muted)] dash-tabular">
                              {inv
                                ? `${formatRecipeMoney(inv.cost)}/${inv.unit} · stock ${inv.stock} ${inv.unit}`
                                : ""}
                            </p>
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="number"
                              min={0.01}
                              step="any"
                              value={row.quantity}
                              onChange={(e) =>
                                updateIngredient(idx, {
                                  quantity: Math.max(0, Number(e.target.value)),
                                })
                              }
                              className="w-20 h-8 px-2 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs font-semibold text-[var(--dash-text)] dash-tabular"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <select
                              value={row.unit}
                              onChange={(e) =>
                                updateIngredient(idx, {
                                  unit: e.target.value as DesignerIngredientRow["unit"],
                                })
                              }
                              className="h-8 px-2 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)]"
                            >
                              {UNITS.map((u) => (
                                <option key={u} value={u}>
                                  {u}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2 px-2 text-right font-semibold text-[var(--dash-text)] dash-tabular">
                            {formatRecipeMoney(sub)}
                          </td>
                          <td className="py-2 pl-2 text-right">
                            <button
                              type="button"
                              aria-label="Quitar insumo"
                              onClick={() =>
                                setIngredients((prev) =>
                                  prev.filter((_, i) => i !== idx)
                                )
                              }
                              className="p-1.5 rounded-lg text-[var(--dash-text-muted)] hover:text-[var(--dash-danger-text)]"
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Protocolo de preparación */}
          <section className="dash-panel p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ListOrdered size={15} className="text-[var(--dash-accent-text)]" />
                <h3 className="text-xs font-semibold text-[var(--dash-text)]">
                  Protocolo de preparación
                </h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  setSteps((prev) => [
                    ...prev,
                    { stepNumber: prev.length + 1, instruction: "", time: 30 },
                  ])
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
              >
                <Plus size={12} />
                Agregar paso
              </button>
            </div>

            <div className="space-y-2.5">
              {steps.map((step, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 flex items-start gap-3"
                >
                  <span className="h-7 w-7 rounded-lg bg-[var(--dash-accent-tint)] border border-[var(--dash-accent-border)] text-[var(--dash-accent-text)] text-xs font-bold flex items-center justify-center shrink-0 dash-tabular">
                    {String(idx + 1).padStart(2, "0")}
                  </span>

                  <div className="flex-1 space-y-2">
                    <textarea
                      rows={2}
                      value={step.instruction}
                      onChange={(e) =>
                        setSteps((prev) =>
                          prev.map((s, i) =>
                            i === idx ? { ...s, instruction: e.target.value } : s
                          )
                        )
                      }
                      placeholder={`Instrucción del paso ${idx + 1}...`}
                      className="w-full rounded-lg px-2.5 py-1.5 text-xs bg-[var(--dash-surface)] border border-[var(--dash-border)] text-[var(--dash-text)] resize-none focus:outline-none focus:border-[var(--dash-gold-border)]"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--dash-text-muted)]">
                        <Clock size={11} />
                        <span>Duración (seg):</span>
                        <input
                          type="number"
                          min={0}
                          value={step.time}
                          onChange={(e) =>
                            setSteps((prev) =>
                              prev.map((s, i) =>
                                i === idx
                                  ? { ...s, time: Math.max(0, Number(e.target.value)) }
                                  : s
                              )
                            )
                          }
                          className="w-16 h-6 px-2 rounded border border-[var(--dash-border)] bg-[var(--dash-surface)] text-[11px] text-[var(--dash-text)] dash-tabular"
                        />
                      </label>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveStep(idx, -1)}
                          aria-label="Subir paso"
                          className="p-1 text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                        >
                          <ArrowUp size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveStep(idx, 1)}
                          aria-label="Bajar paso"
                          className="p-1 text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                        >
                          <ArrowDown size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSteps((prev) =>
                              prev.length > 1
                                ? prev.filter((_, i) => i !== idx)
                                : prev
                            )
                          }
                          aria-label="Eliminar paso"
                          className="p-1 text-[var(--dash-text-muted)] hover:text-[var(--dash-danger-text)]"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Columna derecha: Producto asociado, Rentabilidad y Variantes */}
        <div className="lg:col-span-4 space-y-4">
          <section className="dash-panel p-4 space-y-3">
            <h3 className="text-xs font-semibold text-[var(--dash-text)]">
              Producto asociado
            </h3>

            {/* Toggle auto-crear vs vincular */}
            {!isEditing && !isCreatingVariant && (
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]">
                <button
                  type="button"
                  onClick={() => setProductMode("create")}
                  className={`py-1.5 rounded-lg text-[11px] font-medium ${
                    productMode === "create"
                      ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                      : "text-[var(--dash-text-muted)]"
                  }`}
                >
                  Auto-crear
                </button>
                <button
                  type="button"
                  onClick={() => setProductMode("existing")}
                  className={`py-1.5 rounded-lg text-[11px] font-medium ${
                    productMode === "existing"
                      ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                      : "text-[var(--dash-text-muted)]"
                  }`}
                >
                  Vincular existente
                </button>
              </div>
            )}

            {productMode === "create" ? (
              <div className="space-y-3">
                <div>
                  <label className="text-[11px] text-[var(--dash-text-muted)] block mb-1">
                    Nombre en carta *
                  </label>
                  <input
                    value={newProductName}
                    onChange={(e) => setNewProductName(e.target.value)}
                    placeholder="Ej: Negroni trufado"
                    className={inputCls()}
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[var(--dash-text-muted)] block mb-1">
                    Precio venta POS ($) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={newProductPrice}
                    onChange={(e) => setNewProductPrice(Number(e.target.value))}
                    className={`${inputCls()} dash-tabular font-semibold`}
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="text-[11px] text-[var(--dash-text-muted)] block mb-1">
                  Producto de la carta
                </label>
                <select
                  value={existingProductId}
                  onChange={(e) => setExistingProductId(e.target.value)}
                  className={inputCls()}
                >
                  <option value="">Selecciona un producto...</option>
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {formatNaturalName(p.name)} ({formatRecipeMoney(p.price)})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Estación */}
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: "drink", label: "Barra", icon: Wine },
                  { id: "food", label: "Cocina", icon: UtensilsCrossed },
                ] as const
              ).map((s) => {
                const Icon = s.icon;
                const active = type === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setType(s.id)}
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-medium ${
                      active
                        ? s.id === "food"
                          ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                          : "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                        : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
                    }`}
                  >
                    <Icon size={13} />
                    {s.label}
                  </button>
                );
              })}
            </div>

            <div>
              <label className="text-[11px] text-[var(--dash-text-muted)] block mb-1">
                Categoría
              </label>
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Ej: Coctelería clásica"
                className={inputCls()}
              />
            </div>

            <div>
              <label className="text-[11px] text-[var(--dash-text-muted)] block mb-1">
                Método / resumen de servicio
              </label>
              <input
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                placeholder="Ej: Refrescado en vaso mezclador"
                className={inputCls()}
              />
            </div>

            <ImageFieldInput
              label="Imagen de la receta (opcional)"
              value={image}
              file={imageFile}
              aspectClass="aspect-[16/9]"
              helperText="PNG, JPG o WebP hasta 8 MB, o pega una URL directa."
              onChangeFile={(file) => setImageFile(file)}
              onChangeUrl={(url) => setImage(url)}
            />

            {/* Datos de variante si aplica */}
            {(isCreatingVariant || initialRecipe?.isPrimary === false) && (
              <div className="pt-2 border-t border-[var(--dash-border)] space-y-2">
                <label className="text-[11px] text-[var(--dash-accent-text)] font-medium block">
                  Nombre de variante *
                </label>
                <input
                  value={variantName}
                  onChange={(e) => setVariantName(e.target.value)}
                  placeholder="Ej: Doble, Reserva, Sin gluten"
                  className={inputCls()}
                />
                <select
                  value={variantType}
                  onChange={(e) =>
                    setVariantType(e.target.value as "size" | "spirit" | "dietary")
                  }
                  className={inputCls()}
                >
                  <option value="size">Tamaño</option>
                  <option value="spirit">Destilado base</option>
                  <option value="dietary">Dietética</option>
                </select>
              </div>
            )}
          </section>

          {/* Métricas en vivo */}
          <section className="dash-panel p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--dash-text-muted)]">Venta POS</span>
              <span className="font-bold text-[var(--dash-text)] dash-tabular">
                {formatRecipeMoney(activeSalePrice)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[var(--dash-text-muted)]">Ganancia neta</span>
              <span className="font-bold text-[var(--dash-text)] dash-tabular">
                {formatRecipeMoney(profit)}
              </span>
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--dash-text-muted)]">Margen bruto</span>
                <span className={`font-bold dash-tabular ${getMarginToneClass(marginPct)}`}>
                  {marginPct !== null ? `${marginPct}%` : "N/A"}
                </span>
              </div>
              <div className="h-2 rounded-full bg-[var(--dash-surface-subtle)] overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    marginPct !== null && marginPct >= 60
                      ? "bg-[var(--dash-success)]"
                      : marginPct !== null && marginPct >= 40
                        ? "bg-[var(--dash-gold)]"
                        : "bg-[var(--dash-danger)]"
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, marginPct ?? 0))}%` }}
                />
              </div>
            </div>
            <div className="pt-2 border-t border-[var(--dash-border)] flex items-center justify-between text-xs">
              <span className="text-[var(--dash-text-muted)]">Tiempo total</span>
              <span className="font-semibold text-[var(--dash-text)] dash-tabular">
                {formatSecondsCompact(totalSeconds)}
              </span>
            </div>
          </section>

          {/* Variantes vinculadas */}
          {isEditing && initialRecipe && (
            <section className="dash-panel p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <GitBranch size={13} className="text-[var(--dash-accent-text)]" />
                  <h3 className="text-xs font-semibold text-[var(--dash-text)]">
                    Variantes ({variants.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onCreateVariant(initialRecipe)}
                  className="text-[11px] font-medium text-[var(--dash-gold-text)] hover:underline"
                >
                  + Nueva
                </button>
              </div>
              {variants.length === 0 ? (
                <p className="text-[11px] text-[var(--dash-text-muted)]">
                  Sin variantes todavía.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {variants.map((v) => (
                    <button
                      key={v._id}
                      type="button"
                      onClick={() => onSelectRecipe(v)}
                      className="w-full px-3 py-2 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-left text-xs hover:border-[var(--dash-gold-border)] flex items-center justify-between"
                    >
                      <span className="font-medium text-[var(--dash-text)]">
                        {formatNaturalName(v.variantName || "Variante")}
                      </span>
                      <span className="text-[11px] text-[var(--dash-text-muted)] dash-tabular">
                        {formatRecipeMoney(v.totalCost)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      {/* Footer sticky */}
      <div className="sticky bottom-3 z-20 dash-panel px-4 py-3 flex items-center justify-end gap-2 shadow-lg">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="px-4 py-2 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]"
        >
          Descartar cambios
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90 disabled:opacity-60"
        >
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          {isEditing ? "Guardar cambios" : "Guardar receta"}
        </button>
      </div>
    </form>
  );
}
