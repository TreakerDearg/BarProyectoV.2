import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Trash2, RefreshCw, Wine } from "lucide-react";
import api from "../../../../services/api";
import type {
  RouletteCategory,
  RouletteConfig,
  RouletteDrink,
  RouletteRarity,
} from "../../types/roulette";
import {
  CATEGORY_LABELS,
  RARITY_META,
  RARITY_ORDER,
  formatCurrencyAR,
  getLinkedProduct,
  mapProductToCategory,
} from "../../utils/rouletteMath";
import RarityBadge from "../RarityBadge";

interface CatalogProduct {
  _id: string;
  name: string;
  category?: string;
  drinkStyle?: string;
  price?: number;
  cost?: number;
  type?: string;
  stock?: number;
  available?: boolean;
  image?: string;
}

interface PoolManagementViewProps {
  drinks: RouletteDrink[];
  config: RouletteConfig;
  onCreate: (drink: Partial<RouletteDrink>) => Promise<{ success: boolean; error?: string }>;
  onUpdate: (id: string, updates: Partial<RouletteDrink>) => Promise<unknown>;
  onRemove: (id: string) => Promise<{ success: boolean; error?: string }>;
  onNotify: (type: "success" | "error", title: string, message: string) => void;
}

export default function PoolManagementView({
  drinks,
  config,
  onCreate,
  onUpdate,
  onRemove,
  onNotify,
}: PoolManagementViewProps) {
  const [poolSearch, setPoolSearch] = useState("");
  const [catalog, setCatalog] = useState<CatalogProduct[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [onlyDrinks, setOnlyDrinks] = useState(true);

  // Quick-add defaults (inline, no modal!)
  const [defaultWeight, setDefaultWeight] = useState(10);
  const [defaultRarity, setDefaultRarity] = useState<RouletteRarity>("COMMON");
  const [addingId, setAddingId] = useState<string | null>(null);

  const loadCatalog = async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const { data } = await api.get("/products");
      const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
      setCatalog(list);
    } catch {
      setCatalogError("No se pudo cargar el catálogo de productos.");
    } finally {
      setCatalogLoading(false);
    }
  };

  useEffect(() => {
    loadCatalog();
  }, []);

  const existingProductIds = useMemo(() => {
    const set = new Set<string>();
    drinks.forEach((d) => {
      const p = getLinkedProduct(d);
      if (p?._id) set.add(p._id);
      else if (typeof d.product === "string") set.add(d.product);
    });
    return set;
  }, [drinks]);

  const existingNames = useMemo(
    () => new Set(drinks.map((d) => d.name.trim().toLowerCase())),
    [drinks]
  );

  const filteredPool = useMemo(() => {
    const q = poolSearch.trim().toLowerCase();
    return drinks.filter((d) => {
      if (!q) return true;
      return d.name.toLowerCase().includes(q) || d.category.toLowerCase().includes(q);
    });
  }, [drinks, poolSearch]);

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return catalog.filter((p) => {
      if (onlyDrinks && p.type && p.type !== "drink") return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.category || "").toLowerCase().includes(q)
      );
    });
  }, [catalog, catalogSearch, onlyDrinks]);

  const activeCount = drinks.filter((d) => d.active).length;

  const handleAddProduct = async (product: CatalogProduct) => {
    setAddingId(product._id);
    const category = mapProductToCategory(product);
    const result = await onCreate({
      name: product.name,
      product: product._id,
      weight: defaultWeight,
      rarity: defaultRarity,
      category,
      color: RARITY_META[defaultRarity].hex,
      price: product.price ?? 0,
    });
    setAddingId(null);

    if (result.success) {
      onNotify("success", "Trago agregado", `${product.name} se sumó al pool como ${RARITY_META[defaultRarity].label}.`);
    } else {
      const msg =
        result.error === "duplicate"
          ? `${product.name} ya está en la ruleta.`
          : result.error ?? "No se pudo agregar.";
      onNotify("error", "No se pudo agregar", msg);
    }
  };

  const handleRemove = async (drink: RouletteDrink) => {
    const res = await onRemove(drink._id);
    if (res.success) {
      onNotify("success", "Trago quitado", `${drink.name} se quitó del pool.`);
    } else if (res.error === "last_active") {
      onNotify("error", "Acción bloqueada", "No puedes quitar el último trago activo.");
    } else {
      onNotify("error", "Error", res.error ?? "No se pudo eliminar.");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* Left: Current pool with inline edits */}
      <section className="lg:col-span-7 rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] p-4 sm:p-5 space-y-3.5 shadow-[var(--dash-shadow-card)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--dash-border)] pb-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--dash-text)]">
              Tragos en el pool ({drinks.length})
            </h2>
            <p className="text-xs text-[var(--dash-text-muted)]">
              Edita rareza, categoría, peso o estado directamente sin salir de esta vista.
            </p>
          </div>
          <div className="relative w-full sm:w-56">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={poolSearch}
              onChange={(e) => setPoolSearch(e.target.value)}
              placeholder="Buscar en el pool..."
              aria-label="Buscar tragos en el pool"
              className="w-full pl-8 pr-3 py-1.5 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dash-gold)]"
            />
          </div>
        </div>

        {filteredPool.length === 0 ? (
          <div className="py-10 text-center rounded-[var(--dash-radius-control)] border border-dashed border-[var(--dash-border)] text-xs text-[var(--dash-text-muted)]">
            No se encontraron tragos en el pool.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-[var(--dash-radius-control)] border border-[var(--dash-border)]">
            <table className="w-full text-xs text-left">
              <thead className="bg-[var(--dash-surface-elevated)] text-[var(--dash-text-muted)] border-b border-[var(--dash-border)]">
                <tr>
                  <th className="px-3 py-2.5 font-medium">Trago</th>
                  <th className="px-3 py-2.5 font-medium">Categoría</th>
                  <th className="px-3 py-2.5 font-medium">Rareza</th>
                  <th className="px-3 py-2.5 font-medium text-right">Peso</th>
                  <th className="px-3 py-2.5 font-medium text-right">Prob.</th>
                  <th className="px-3 py-2.5 font-medium text-center">Estado</th>
                  <th className="px-3 py-2.5 font-medium text-right">Quitar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--dash-border)]">
                {filteredPool.map((drink) => {
                  const canDisable = !drink.active || activeCount > 1;
                  const product = getLinkedProduct(drink);
                  return (
                    <tr key={drink._id} className="hover:bg-[var(--dash-surface-hover)]">
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-[var(--dash-text)] capitalize">
                          {drink.name}
                        </div>
                        <div className="text-[11px] text-[var(--dash-text-muted)] tabular-nums">
                          {product ? `Vinculado · ${formatCurrencyAR(product.price)}` : "Sin vínculo a catálogo"}
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <select
                          aria-label={`Categoría de ${drink.name}`}
                          value={drink.category}
                          onChange={(e) =>
                            onUpdate(drink._id, { category: e.target.value as RouletteCategory })
                          }
                          className="px-2 py-1 rounded-[6px] border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs text-[var(--dash-text)]"
                        >
                          {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                            <option key={k} value={k}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2.5">
                        <select
                          aria-label={`Rareza de ${drink.name}`}
                          value={drink.rarity}
                          onChange={(e) =>
                            onUpdate(drink._id, { rarity: e.target.value as RouletteRarity })
                          }
                          className="px-2 py-1 rounded-[6px] border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs text-[var(--dash-text)]"
                        >
                          {RARITY_ORDER.map((r) => (
                            <option key={r} value={r}>
                              {RARITY_META[r].label} (x{config.rarityModifiers[r]})
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <input
                          type="number"
                          min={1}
                          max={1000}
                          aria-label={`Peso de ${drink.name}`}
                          value={drink.weight}
                          onChange={(e) => {
                            const w = Math.max(1, Math.min(1000, Math.round(Number(e.target.value) || 1)));
                            onUpdate(drink._id, { weight: w });
                          }}
                          className="w-14 px-1.5 py-1 rounded-[6px] border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs font-semibold text-center tabular-nums text-[var(--dash-text)]"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-[var(--dash-gold-text)]">
                        {(drink.probability ?? 0).toFixed(1)}%
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={drink.active}
                          aria-label={`${drink.active ? "Desactivar" : "Activar"} ${drink.name}`}
                          disabled={!canDisable}
                          onClick={() => onUpdate(drink._id, { active: !drink.active })}
                          className={`relative inline-flex h-5 w-9 items-center rounded-full border transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                            drink.active
                              ? "bg-[var(--dash-success)] border-[var(--dash-success)]"
                              : "bg-[var(--dash-surface-elevated)] border-[var(--dash-border-strong)]"
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                              drink.active ? "translate-x-4" : "translate-x-0.5"
                            }`}
                          />
                        </button>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemove(drink)}
                          aria-label={`Quitar ${drink.name} del pool`}
                          className="inline-flex items-center justify-center w-8 h-8 rounded-[6px] border border-transparent text-[var(--dash-text-muted)] hover:text-[var(--dash-danger-text)] hover:bg-[var(--dash-danger-tint)] hover:border-[var(--dash-danger-border)] transition-colors"
                        >
                          <Trash2 size={14} aria-hidden="true" />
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

      {/* Right: Inline catalog quick-add (no modal jumping!) */}
      <section className="lg:col-span-5 rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] p-4 sm:p-5 space-y-3.5 shadow-[var(--dash-shadow-card)]">
        <div className="flex items-center justify-between border-b border-[var(--dash-border)] pb-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--dash-text)]">Catálogo disponible</h2>
            <p className="text-xs text-[var(--dash-text-muted)]">
              Suma productos al pool en un clic con la configuración elegida.
            </p>
          </div>
          <button
            type="button"
            onClick={loadCatalog}
            aria-label="Recargar catálogo"
            className="inline-flex items-center justify-center w-8 h-8 rounded-[6px] border border-[var(--dash-border)] bg-[var(--dash-surface-elevated)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
          >
            <RefreshCw size={13} className={catalogLoading ? "animate-spin" : ""} aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 p-3 rounded-[var(--dash-radius-control)] bg-[var(--dash-surface-subtle)] border border-[var(--dash-border)]">
          <div>
            <label htmlFor="pool-default-weight" className="text-[11px] font-medium text-[var(--dash-text-muted)] block mb-1">
              Peso inicial
            </label>
            <input
              id="pool-default-weight"
              type="number"
              min={1}
              max={1000}
              value={defaultWeight}
              onChange={(e) =>
                setDefaultWeight(Math.max(1, Math.min(1000, Math.round(Number(e.target.value) || 1))))
              }
              className="w-full px-2.5 py-1.5 rounded-[6px] border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs font-semibold text-[var(--dash-text)] tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="pool-default-rarity" className="text-[11px] font-medium text-[var(--dash-text-muted)] block mb-1">
              Rareza inicial
            </label>
            <select
              id="pool-default-rarity"
              value={defaultRarity}
              onChange={(e) => setDefaultRarity(e.target.value as RouletteRarity)}
              className="w-full px-2.5 py-1.5 rounded-[6px] border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs font-medium text-[var(--dash-text)]"
            >
              {RARITY_ORDER.map((r) => (
                <option key={r} value={r}>
                  {RARITY_META[r].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={catalogSearch}
              onChange={(e) => setCatalogSearch(e.target.value)}
              placeholder="Buscar producto..."
              aria-label="Buscar producto del catálogo"
              className="w-full pl-8 pr-3 py-1.5 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)]"
            />
          </div>
          <button
            type="button"
            onClick={() => setOnlyDrinks((v) => !v)}
            className={`px-2.5 py-1.5 rounded-[var(--dash-radius-control)] border text-xs font-medium whitespace-nowrap ${
              onlyDrinks
                ? "bg-[var(--dash-gold-tint)] border-[var(--dash-gold-border)] text-[var(--dash-gold-text)]"
                : "border-[var(--dash-border)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
            }`}
          >
            Solo bebidas
          </button>
        </div>

        {catalogLoading ? (
          <div className="py-10 text-center text-xs text-[var(--dash-text-muted)]">
            Cargando productos...
          </div>
        ) : catalogError ? (
          <div className="py-8 text-center space-y-2">
            <p className="text-xs text-[var(--dash-danger-text)]">{catalogError}</p>
            <button
              type="button"
              onClick={loadCatalog}
              className="px-3 py-1.5 rounded-[6px] border border-[var(--dash-border)] text-xs text-[var(--dash-text)]"
            >
              Reintentar
            </button>
          </div>
        ) : filteredCatalog.length === 0 ? (
          <div className="py-10 text-center text-xs text-[var(--dash-text-muted)]">
            Sin productos que coincidan con la búsqueda.
          </div>
        ) : (
          <ul className="space-y-2 max-h-[420px] overflow-y-auto dash-scrollbar pr-1">
            {filteredCatalog.map((product) => {
              const alreadyAdded =
                existingProductIds.has(product._id) ||
                existingNames.has(product.name.trim().toLowerCase());
              const unavailable = product.available === false;
              return (
                <li
                  key={product._id}
                  className="flex items-center justify-between gap-2.5 p-2.5 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.name}
                        width={36}
                        height={36}
                        className="w-9 h-9 rounded-[6px] object-cover shrink-0 border border-[var(--dash-border)]"
                      />
                    ) : (
                      <div
                        className="w-9 h-9 rounded-[6px] bg-[var(--dash-surface-elevated)] border border-[var(--dash-border)] flex items-center justify-center text-[var(--dash-text-muted)] shrink-0"
                        aria-hidden="true"
                      >
                        <Wine size={15} />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--dash-text)] truncate">
                        {product.name}
                      </p>
                      <div className="flex items-center gap-2 text-[11px] text-[var(--dash-text-muted)]">
                        <span className="truncate capitalize">{product.category || "sin categoría"}</span>
                        <span className="tabular-nums font-medium text-[var(--dash-text-secondary)]">
                          {formatCurrencyAR(product.price)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {alreadyAdded ? (
                    <RarityBadge rarity={drinks.find((d) => {
                      const p = getLinkedProduct(d);
                      return p?._id === product._id || d.name.trim().toLowerCase() === product.name.trim().toLowerCase();
                    })?.rarity ?? "COMMON"} size="sm" />
                  ) : (
                    <button
                      type="button"
                      disabled={unavailable || addingId === product._id}
                      onClick={() => handleAddProduct(product)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] bg-[var(--dash-gold)] text-[#09090B] text-xs font-semibold hover:brightness-105 disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                    >
                      <Plus size={13} aria-hidden="true" />
                      <span>{addingId === product._id ? "..." : "Agregar"}</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
