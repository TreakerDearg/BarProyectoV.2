import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ChefHat,
  GlassWater,
  Layers,
  Loader2,
  Plus,
  Save,
  Search,
  Sparkles,
  Star,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import type { HomeFeaturedConfig } from "../../admin/services/configService";

export interface WebProductLite {
  _id?: string;
  id?: string;
  name: string;
  price?: number;
  category?: string;
  type?: string;
  image?: string;
  isAvailable?: boolean;
  available?: boolean;
}

interface FeaturedShowcaseTabProps {
  config: HomeFeaturedConfig;
  products: WebProductLite[];
  saving: boolean;
  currencySymbol: string;
  onChange: (next: HomeFeaturedConfig) => void;
  onSave: () => Promise<void>;
}

const getPid = (p: WebProductLite) => String(p._id || p.id || "");

export default function FeaturedShowcaseTab({
  config,
  products,
  saving,
  currencySymbol,
  onChange,
  onSave,
}: FeaturedShowcaseTabProps) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "drink" | "food">("all");
  const selectedIds = config.productIds || [];
  const limit = config.maxItems || 6;

  const toggleProduct = (productId: string) => {
    if (selectedIds.includes(productId)) {
      onChange({ ...config, productIds: selectedIds.filter((id) => id !== productId) });
      return;
    }
    if (selectedIds.length >= limit) return;
    onChange({ ...config, productIds: [...selectedIds, productId] });
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= selectedIds.length) return;
    const copy = [...selectedIds];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    onChange({ ...config, productIds: copy });
  };

  const filteredProducts = products.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchText =
      !q ||
      p.name?.toLowerCase().includes(q) ||
      p.category?.toLowerCase().includes(q);
    const matchType = typeFilter === "all" || p.type === typeFilter;
    return matchText && matchType;
  });

  return (
    <div className="space-y-4">
      <section className="dash-panel p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[var(--dash-border)]">
          <div>
            <h2 className="text-sm font-semibold text-[var(--dash-text)] inline-flex items-center gap-2">
              <Star size={15} className="text-[var(--dash-gold-text)]" />
              Textos y cupo de la sección destacados
            </h2>
            <p className="text-xs text-[var(--dash-text-muted)] mt-0.5">
              Personaliza el encabezado visible en la portada y cuántos productos priorizar.
            </p>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] text-[var(--dash-text-muted)] mr-1">Cupo:</span>
            {[4, 6, 8].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() =>
                  onChange({
                    ...config,
                    maxItems: n,
                    productIds: selectedIds.slice(0, n),
                  })
                }
                className={`h-8 px-3 rounded-lg text-xs font-medium border transition-colors dash-tabular ${
                  limit === n
                    ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border-[var(--dash-gold-border)]"
                    : "bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] border-[var(--dash-border)]"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-[var(--dash-text-secondary)] mb-1">
              Etiqueta superior
            </label>
            <input
              type="text"
              value={config.badge}
              onChange={(e) => onChange({ ...config, badge: e.target.value })}
              placeholder="Ej: Recomendados de la Casa"
              className="w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] focus:outline-none focus:border-[var(--dash-gold-border)]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[var(--dash-text-secondary)] mb-1">
              Título principal
            </label>
            <input
              type="text"
              value={config.headline}
              onChange={(e) => onChange({ ...config, headline: e.target.value })}
              placeholder="Ej: Selección de la Casa"
              className="w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] focus:outline-none focus:border-[var(--dash-gold-border)]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[var(--dash-text-secondary)] mb-1">
              Subtítulo
            </label>
            <input
              type="text"
              value={config.subtitle}
              onChange={(e) => onChange({ ...config, subtitle: e.target.value })}
              placeholder="Ej: Cócteles insignia y platos de autor."
              className="w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] focus:outline-none focus:border-[var(--dash-gold-border)]"
            />
          </div>
        </div>

        {/* Vista previa */}
        <div className="rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-surface-subtle)] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]">
              <Sparkles size={11} />
              {config.badge || "Recomendados de la Casa"}
            </span>
            <h3 className="text-base font-bold text-[var(--dash-text)] truncate">
              {config.headline || "Selección de la Casa"}
            </h3>
            <p className="text-xs text-[var(--dash-text-muted)] truncate">
              {config.subtitle || "Cócteles insignia y platos de autor."}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <p className="text-sm font-bold text-[var(--dash-gold-text)] dash-tabular">
                {selectedIds.length} / {limit}
              </p>
              <p className="text-[10px] text-[var(--dash-text-muted)]">Seleccionados</p>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() => void onSave()}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90 disabled:opacity-50"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              Guardar destacados
            </button>
          </div>
        </div>
      </section>

      {/* Bandeja ordenada */}
      <section className="dash-panel p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[var(--dash-text)] inline-flex items-center gap-1.5">
            <Layers size={14} className="text-[var(--dash-accent-text)]" />
            Orden en portada ({selectedIds.length} de {limit})
          </span>
          {selectedIds.length === 0 && (
            <span className="text-[11px] text-[var(--dash-gold-text)]">
              Sin selección manual, la web muestra automáticamente los productos más valorados.
            </span>
          )}
        </div>

        {selectedIds.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {selectedIds.map((id, idx) => {
              const prod = products.find((p) => getPid(p) === id);
              const unavailable = prod && (prod.isAvailable === false || prod.available === false);
              return (
                <div
                  key={id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-surface-subtle)] px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="h-5 w-5 rounded-md bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)] text-[10px] font-bold flex items-center justify-center shrink-0 dash-tabular">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-medium text-[var(--dash-text)] truncate">
                        {prod?.name || `Producto (${id.slice(-4)})`}
                      </p>
                      <div className="flex items-center gap-2 text-[10px] text-[var(--dash-text-muted)] dash-tabular">
                        <span>
                          {currencySymbol}
                          {Number(prod?.price || 0).toLocaleString("es-AR")}
                        </span>
                        {unavailable && (
                          <span className="inline-flex items-center gap-0.5 text-[var(--dash-danger-text)]">
                            <AlertTriangle size={10} /> Sin stock
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, -1)}
                      aria-label="Subir posición"
                      className="p-1 rounded-md border border-[var(--dash-border)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] disabled:opacity-30"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === selectedIds.length - 1}
                      onClick={() => moveItem(idx, 1)}
                      aria-label="Bajar posición"
                      className="p-1 rounded-md border border-[var(--dash-border)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] disabled:opacity-30"
                    >
                      <ArrowDown size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleProduct(id)}
                      aria-label="Quitar de portada"
                      className="p-1 rounded-md border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Catálogo seleccionable */}
      <section className="dash-panel p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-[var(--dash-text)]">
              Catálogo disponible
            </h3>
            <p className="text-xs text-[var(--dash-text-muted)]">
              Marca los cócteles y platos que quieres priorizar en la portada.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                size={13}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)]"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar producto..."
                className="h-9 pl-8 pr-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] w-52 focus:outline-none focus:border-[var(--dash-gold-border)]"
              />
            </div>

            <div className="inline-flex rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-0.5">
              {(
                [
                  { id: "all", label: "Todos" },
                  { id: "drink", label: "Bebidas" },
                  { id: "food", label: "Comidas" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTypeFilter(f.id)}
                  className={`h-8 px-2.5 rounded-lg text-[11px] font-medium transition-colors ${
                    typeFilter === f.id
                      ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                      : "text-[var(--dash-text-muted)] border border-transparent"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 max-h-[520px] overflow-y-auto pr-1 dash-scrollbar">
          {filteredProducts.map((prod) => {
            const pId = getPid(prod);
            const isSelected = selectedIds.includes(pId);
            const isFull = selectedIds.length >= limit;
            const unavailable = prod.isAvailable === false || prod.available === false;

            return (
              <div
                key={pId}
                className={`p-3 rounded-xl border flex flex-col justify-between gap-2.5 transition-colors ${
                  isSelected
                    ? "bg-[var(--dash-gold-tint)]/30 border-[var(--dash-gold-border)]"
                    : "bg-[var(--dash-surface-subtle)] border-[var(--dash-border)]"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {prod.image ? (
                    <img
                      src={prod.image}
                      alt={prod.name}
                      className="w-11 h-11 rounded-lg object-cover border border-[var(--dash-border)] shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] flex items-center justify-center shrink-0">
                      {prod.type === "drink" ? (
                        <GlassWater size={18} className="text-[var(--dash-cyan-text)]" />
                      ) : (
                        <ChefHat size={18} className="text-[var(--dash-text-muted)]" />
                      )}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="text-[10px] font-medium text-[var(--dash-text-muted)] uppercase truncate">
                        {prod.category || "Carta"}
                      </span>
                      {isSelected && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-[var(--dash-gold)] text-[#09090b]">
                          EN HOME
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-[var(--dash-text)] truncate">
                      {prod.name}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5 text-xs dash-tabular">
                      <span className="font-bold text-[var(--dash-gold-text)]">
                        {currencySymbol}
                        {Number(prod.price || 0).toLocaleString("es-AR")}
                      </span>
                      {unavailable && (
                        <span className="text-[10px] text-[var(--dash-danger-text)]">
                          No disp.
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!isSelected && isFull}
                  onClick={() => toggleProduct(pId)}
                  className={`w-full h-8 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 border transition-colors ${
                    isSelected
                      ? "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]"
                      : isFull
                        ? "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-muted)] opacity-50 cursor-not-allowed"
                        : "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text)] hover:border-[var(--dash-gold-border)] hover:text-[var(--dash-gold-text)]"
                  }`}
                >
                  {isSelected ? (
                    <>
                      <Trash2 size={12} /> Quitar
                    </>
                  ) : (
                    <>
                      <Plus size={12} /> Destacar
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
