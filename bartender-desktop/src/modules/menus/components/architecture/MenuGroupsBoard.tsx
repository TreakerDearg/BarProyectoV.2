import { useState } from "react";
import {
  Check,
  Clock,
  Copy,
  Eye,
  FolderPlus,
  Layers,
  Settings,
  Target,
  Trash2,
  UtensilsCrossed,
  Wine,
  X,
} from "lucide-react";
import type { Menu } from "../../../../types/menu";
import type { Product } from "../../../../types/product";
import type { Recipe } from "../../../recipes/types/recipe";
import type { InventoryItem } from "../../../inventory/types/inventory";
import {
  extractProductRefId,
  formatMenuPrice,
  formatNaturalLabel,
  getProductStockBadge,
} from "../../utils/menuArchitectureHelpers";
import MenuIdentityEditor from "../MenuIdentityEditor";
import MenuConfigPanel from "../MenuConfigPanel";
import MenuRealtimePreview from "../MenuRealtimePreview";

export type ArchitectSubTab = "groups" | "identity" | "config" | "preview";

interface MenuGroupsBoardProps {
  menu: Menu;
  subTab: ArchitectSubTab;
  onSubTabChange: (tab: ArchitectSubTab) => void;
  activeGroupIndex: number;
  onSelectGroupIndex: (idx: number) => void;
  productsById: Map<string, Product>;
  recipesByProduct: Map<string, Recipe>;
  inventoryMap: Map<string, InventoryItem>;
  onUpdateMenuDraft: (updates: Partial<Menu>) => void;
  onAddGroup: (name: string) => void;
  onRemoveGroup: (index: number) => void;
  onRemoveProductFromGroup: (groupIndex: number, productId: string) => void;
}

export default function MenuGroupsBoard({
  menu,
  subTab,
  onSubTabChange,
  activeGroupIndex,
  onSelectGroupIndex,
  productsById,
  recipesByProduct,
  inventoryMap,
  onUpdateMenuDraft,
  onAddGroup,
  onRemoveGroup,
  onRemoveProductFromGroup,
}: MenuGroupsBoardProps) {
  const [newGroupName, setNewGroupName] = useState("");
  const [addingGroup, setAddingGroup] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [confirmRemoveIdx, setConfirmRemoveIdx] = useState<number | null>(null);

  const categories = menu.categories ?? [];

  const handleCopyPublicLink = async () => {
    const slug = menu.slug || menu._id || "";
    const url = `${window.location.origin}/menu/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      /* ignore */
    }
  };

  const handleCreateGroup = () => {
    const clean = newGroupName.trim();
    if (!clean) return;
    onAddGroup(clean);
    setNewGroupName("");
    setAddingGroup(false);
  };

  const subTabs: { id: ArchitectSubTab; label: string; icon: typeof Layers }[] = [
    { id: "groups", label: "Grupos", icon: Layers },
    { id: "identity", label: "Identidad", icon: Target },
    { id: "config", label: "Configuración", icon: Settings },
    { id: "preview", label: "Vista previa", icon: Eye },
  ];

  return (
    <div className="space-y-3">
      {/* Cabecera de la carta activa */}
      <div className="dash-panel p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base font-semibold text-[var(--dash-text)] truncate">
              {menu.name}
            </h2>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                menu.active
                  ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                  : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
              }`}
            >
              {menu.active ? "Activa" : "Borrador"}
            </span>
            {menu.availableHours?.start && menu.availableHours?.end && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] dash-tabular">
                <Clock size={11} />
                {menu.availableHours.start} - {menu.availableHours.end}
              </span>
            )}
          </div>
          {menu.description && (
            <p className="text-xs text-[var(--dash-text-muted)] mt-0.5 truncate">
              {menu.description}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={handleCopyPublicLink}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] shrink-0 self-start sm:self-auto"
        >
          {copiedLink ? <Check size={13} className="text-[var(--dash-success-text)]" /> : <Copy size={13} />}
          {copiedLink ? "Enlace copiado" : "Copiar enlace QR"}
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface)] overflow-x-auto">
        {subTabs.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSubTabChange(t.id)}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                active
                  ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                  : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
              }`}
            >
              <Icon size={13} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Contenido */}
      {subTab === "groups" && (
        <div className="space-y-3">
          {categories.map((cat, idx) => {
            const isSelected = idx === activeGroupIndex;
            const entries = cat.products ?? [];

            return (
              <section
                key={`${cat.name}-${idx}`}
                onClick={() => onSelectGroupIndex(idx)}
                className={`dash-panel p-4 space-y-3 cursor-pointer transition-colors ${
                  isSelected
                    ? "border-[var(--dash-gold-border)]"
                    : "hover:border-[var(--dash-text-muted)]/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                        isSelected
                          ? "bg-[var(--dash-gold)]"
                          : "bg-[var(--dash-accent)]"
                      }`}
                    />
                    <h3 className="text-sm font-semibold text-[var(--dash-text)] truncate">
                      {formatNaturalLabel(cat.name)}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[11px] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] dash-tabular">
                      {entries.length}
                    </span>
                    {isSelected && (
                      <span className="text-[10px] font-semibold text-[var(--dash-gold-text)]">
                        Destino activo
                      </span>
                    )}
                  </div>

                  {confirmRemoveIdx === idx ? (
                    <div
                      className="flex items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => setConfirmRemoveIdx(null)}
                        className="px-2 py-1 rounded-lg text-[11px] border border-[var(--dash-border)] text-[var(--dash-text-secondary)]"
                      >
                        No
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onRemoveGroup(idx);
                          setConfirmRemoveIdx(null);
                        }}
                        className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-[var(--dash-danger)] text-white"
                      >
                        Quitar
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmRemoveIdx(idx);
                      }}
                      aria-label={`Eliminar grupo ${cat.name}`}
                      className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-danger-text)] hover:border-[var(--dash-danger-border)]"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>

                {entries.length === 0 ? (
                  <p className="text-xs text-[var(--dash-text-muted)] py-3 text-center rounded-xl border border-dashed border-[var(--dash-border)]">
                    Selecciona productos desde el Catálogo maestro (+).
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {entries.map((entry) => {
                      const pid = extractProductRefId(entry.product);
                      const prod = productsById.get(pid);
                      const price =
                        entry.price ?? prod?.dynamicPrice ?? prod?.price ?? 0;
                      const stock = prod
                        ? getProductStockBadge(prod, recipesByProduct, inventoryMap)
                        : { status: "no-recipe" as const, label: "Sin receta" };

                      return (
                        <div
                          key={pid}
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-2.5 p-2 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]"
                        >
                          {prod?.image ? (
                            <img
                              src={prod.image}
                              alt={prod.name}
                              className="h-9 w-9 rounded-lg object-cover border border-[var(--dash-border)] shrink-0"
                            />
                          ) : (
                            <div
                              className={`h-9 w-9 rounded-lg border flex items-center justify-center shrink-0 ${
                                prod?.type === "food"
                                  ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
                                  : "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                              }`}
                            >
                              {prod?.type === "food" ? (
                                <UtensilsCrossed size={14} />
                              ) : (
                                <Wine size={14} />
                              )}
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-[var(--dash-text)] truncate">
                              {formatNaturalLabel(prod?.name || "Producto")}
                            </p>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="text-[11px] font-semibold text-[var(--dash-text-secondary)] dash-tabular">
                                {formatMenuPrice(price)}
                              </span>
                              <span
                                className={`text-[10px] font-medium ${
                                  stock.status === "ok"
                                    ? "text-[var(--dash-success-text)]"
                                    : stock.status === "low"
                                      ? "text-[var(--dash-gold-text)]"
                                      : stock.status === "out"
                                        ? "text-[var(--dash-danger-text)]"
                                        : "text-[var(--dash-text-muted)]"
                                }`}
                              >
                                {stock.label}
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            aria-label={`Quitar ${prod?.name || "producto"}`}
                            onClick={() => onRemoveProductFromGroup(idx, pid)}
                            className="p-1 rounded-lg text-[var(--dash-text-muted)] hover:text-[var(--dash-danger-text)] hover:bg-[var(--dash-danger-tint)]"
                          >
                            <X size={13} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}

          {/* Agregar nuevo grupo */}
          {addingGroup ? (
            <div className="dash-panel p-4 flex items-center gap-2">
              <input
                type="text"
                autoFocus
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleCreateGroup();
                  }
                  if (e.key === "Escape") {
                    setAddingGroup(false);
                    setNewGroupName("");
                  }
                }}
                placeholder="Ej: Happy Hour, Entradas, Tragos de autor..."
                className="flex-1 h-9 px-3 rounded-xl border border-[var(--dash-gold-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCreateGroup}
                className="h-9 px-3.5 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b]"
              >
                Agregar
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddingGroup(false);
                  setNewGroupName("");
                }}
                className="h-9 px-3 rounded-xl text-xs border border-[var(--dash-border)] text-[var(--dash-text-secondary)]"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAddingGroup(true)}
              className="w-full py-4 rounded-2xl border border-dashed border-[var(--dash-border)] bg-[var(--dash-surface)]/60 text-xs font-medium text-[var(--dash-text-muted)] hover:text-[var(--dash-gold-text)] hover:border-[var(--dash-gold-border)] flex items-center justify-center gap-2 transition-colors"
            >
              <FolderPlus size={15} />
              Agregar nuevo grupo o categoría
            </button>
          )}
        </div>
      )}

      {subTab === "identity" && (
        <MenuIdentityEditor menu={menu} onUpdate={onUpdateMenuDraft} />
      )}

      {subTab === "config" && (
        <MenuConfigPanel menu={menu} onUpdate={onUpdateMenuDraft} />
      )}

      {subTab === "preview" && <MenuRealtimePreview menu={menu} />}
    </div>
  );
}
