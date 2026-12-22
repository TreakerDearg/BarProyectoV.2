import { useEffect, useMemo, useState } from "react";
import { Loader2, Plus, Save, X } from "lucide-react";
import { getProducts } from "../../../products/services/productService";
import { getMenus } from "../../../menus/services/menuService";
import { updateOrderItems } from "../../services/orderService";
import type { Product } from "../../../../types/product";
import type { Menu } from "../../../menus/types/menu";
import type { Order } from "../../types/order";
import { formatNaturalTitle, getOrderId, getTableDisplay } from "../../utils/orderFormatters";
import OrderEditItemRow, { type EditableOrderItem } from "./OrderEditItemRow";

interface OrderEditModalProps {
  order: Order;
  onClose: () => void;
  onSuccess: () => void;
}

export default function OrderEditModal({ order, onClose, onSuccess }: OrderEditModalProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [menus, setMenus] = useState<Menu[]>([]);
  const [items, setItems] = useState<EditableOrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [prodData, menuData] = await Promise.all([getProducts(), getMenus()]);
        setProducts(Array.isArray(prodData) ? prodData : []);
        setMenus(Array.isArray(menuData) ? menuData : []);

        const mapped: EditableOrderItem[] = (order.items || []).map((item) => ({
          _id: item._id || item.id,
          product:
            typeof item.product === "string"
              ? item.product
              : item.product?._id || item.productId || undefined,
          menu: typeof item.menu === "string" ? item.menu : item.menuId || undefined,
          name:
            (typeof item.product === "object" ? item.product?.name : undefined) ||
            item.name ||
            "Producto",
          quantity: item.quantity,
          price: item.price,
          type: item.type,
          status: item.status,
          notes: item.notes,
        }));
        setItems(mapped);
      } catch {
        setError("No se pudieron cargar los productos para editar");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [order]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q)
    );
  }, [products, search]);

  const filteredMenus = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menus.filter((m) => m.name.toLowerCase().includes(q));
  }, [menus, search]);

  const total = useMemo(
    () => items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    [items]
  );

  const handleSave = async () => {
    const orderId = getOrderId(order);
    if (!orderId || items.length === 0) {
      setError("La comanda debe conservar al menos un ítem");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await updateOrderItems(orderId, items);
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || "Error al guardar los cambios de la comanda");
    } finally {
      setSaving(false);
    }
  };

  const tableInfo = getTableDisplay(order);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Editar comanda"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--dash-border)] bg-[var(--dash-surface)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--dash-border)] px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--dash-text)]">
              Editar comanda · {tableInfo.title}
            </h2>
            <p className="text-xs text-[var(--dash-text-muted)] dash-tabular">
              Comanda #{getOrderId(order).slice(-6).toUpperCase()} · Ajusta cantidades, productos o indicaciones
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar editor de comanda"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-20 text-sm text-[var(--dash-text-muted)]">
            <Loader2 className="h-5 w-5 animate-spin text-[var(--dash-accent)]" />
            <span>Cargando ítems de la comanda...</span>
          </div>
        ) : (
          <div className="flex flex-1 flex-col md:flex-row min-h-0 overflow-hidden">
            {/* Lista de ítems */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3 dash-scrollbar">
              {items.map((item, idx) => (
                <OrderEditItemRow
                  key={item._id || idx}
                  item={item}
                  isReplacing={editingIndex === idx}
                  search={search}
                  onSearchChange={setSearch}
                  filteredProducts={filteredProducts}
                  filteredMenus={filteredMenus}
                  onStartReplace={() => {
                    setEditingIndex(idx);
                    setShowProductPicker(false);
                    setSearch("");
                  }}
                  onReplaceProduct={(p) => {
                    setItems((prev) =>
                      prev.map((it, i) =>
                        i === idx
                          ? {
                              ...it,
                              product: p._id,
                              menu: undefined,
                              name: p.name,
                              price: p.price,
                              type: p.type,
                            }
                          : it
                      )
                    );
                    setEditingIndex(null);
                    setSearch("");
                  }}
                  onReplaceMenu={(m) => {
                    setItems((prev) =>
                      prev.map((it, i) =>
                        i === idx
                          ? {
                              ...it,
                              menu: m._id,
                              product: undefined,
                              name: m.name,
                              price: 0,
                              type: "menu",
                            }
                          : it
                      )
                    );
                    setEditingIndex(null);
                    setSearch("");
                  }}
                  onUpdateQty={(qty) =>
                    setItems((prev) =>
                      qty <= 0
                        ? prev.filter((_, i) => i !== idx)
                        : prev.map((it, i) => (i === idx ? { ...it, quantity: qty } : it))
                    )
                  }
                  onUpdateNotes={(notes) =>
                    setItems((prev) =>
                      prev.map((it, i) => (i === idx ? { ...it, notes } : it))
                    )
                  }
                  onRemove={() =>
                    setItems((prev) => prev.filter((_, i) => i !== idx))
                  }
                />
              ))}

              <button
                type="button"
                onClick={() => {
                  setEditingIndex(null);
                  setShowProductPicker((v) => !v);
                  setSearch("");
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--dash-border-strong)] p-3.5 text-xs font-semibold text-[var(--dash-text-secondary)] hover:border-[var(--dash-gold-border)] hover:text-[var(--dash-gold-text)] transition-colors"
              >
                <Plus className="h-4 w-4" />
                <span>Agregar producto o menú</span>
              </button>

              {showProductPicker && (
                <div className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3.5 space-y-2">
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar producto o menú para agregar..."
                    autoFocus
                    className="h-9 w-full rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface)] px-3 text-sm text-[var(--dash-text)] focus:border-[var(--dash-accent)] focus:outline-none"
                  />
                  {search && (
                    <div className="max-h-48 space-y-1 overflow-y-auto dash-scrollbar">
                      {filteredProducts.map((p) => (
                        <button
                          key={p._id}
                          type="button"
                          onClick={() => {
                            setItems((prev) => [
                              ...prev,
                              {
                                product: p._id,
                                name: p.name,
                                quantity: 1,
                                price: p.price,
                                type: p.type,
                                status: "pending",
                              },
                            ]);
                            setShowProductPicker(false);
                            setSearch("");
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs text-[var(--dash-text)] hover:bg-[var(--dash-surface-hover)]"
                        >
                          <span>{formatNaturalTitle(p.name)}</span>
                          <span className="dash-tabular text-[var(--dash-gold-text)]">
                            ${p.price.toLocaleString("es-AR")}
                          </span>
                        </button>
                      ))}
                      {filteredMenus.map((m) => (
                        <button
                          key={m._id}
                          type="button"
                          onClick={() => {
                            setItems((prev) => [
                              ...prev,
                              {
                                menu: m._id,
                                name: m.name,
                                quantity: 1,
                                price: 0,
                                type: "menu",
                                status: "pending",
                              },
                            ]);
                            setShowProductPicker(false);
                            setSearch("");
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs text-[var(--dash-gold-text)] hover:bg-[var(--dash-surface-hover)]"
                        >
                          <span>Menú: {formatNaturalTitle(m.name)}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Sidebar resumen */}
            <div className="w-full md:w-64 shrink-0 border-t md:border-t-0 md:border-l border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-5 flex flex-col gap-4">
              <h3 className="text-xs font-semibold text-[var(--dash-text-secondary)]">
                Resumen de cambios
              </h3>

              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--dash-text-muted)]">Ítems</span>
                  <span className="font-bold text-[var(--dash-text)] dash-tabular">
                    {items.length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--dash-text-muted)]">Total</span>
                  <span className="text-xl font-bold text-[var(--dash-gold-text)] dash-tabular">
                    ${total.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                {items.filter((i) => i.notes).length > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--dash-text-muted)]">Notas</span>
                    <span className="rounded border border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] px-2 py-0.5 text-xs font-semibold text-[var(--dash-warning-text)] dash-tabular">
                      {items.filter((i) => i.notes).length}
                    </span>
                  </div>
                )}
              </div>

              {error && (
                <div className="rounded-lg border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] px-3 py-2 text-xs text-[var(--dash-danger-text)]">
                  {error}
                </div>
              )}

              <div className="mt-auto space-y-2">
                <button
                  type="button"
                  disabled={saving || items.length === 0}
                  onClick={handleSave}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--dash-gold)] text-[#09090B] text-sm font-semibold hover:brightness-105 transition-all disabled:opacity-45"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Guardando...</span>
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      <span>Guardar cambios</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex h-10 w-full items-center justify-center rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface)] text-sm font-semibold text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
