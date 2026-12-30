"use client";

import { useEffect, useState } from "react";
import { X, UtensilsCrossed, Plus, Check, GlassWater } from "lucide-react";
import type { PublicMenu } from "@/lib/types/api";
import { useClienteStore } from "@/stores/useClienteStore";

interface MenuDetailModalProps {
  menu: PublicMenu | null;
  onClose: () => void;
}

function fmtPrice(n: number): string {
  return n.toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  });
}

export function MenuDetailModal({ menu, onClose }: MenuDetailModalProps) {
  const addToCart = useClienteStore((s) => s.addToCart);
  const [addedId, setAddedId] = useState<string | null>(null);

  useEffect(() => {
    if (!menu) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menu, onClose]);

  if (!menu) return null;

  const handleAdd = (
    productId: string,
    name: string,
    price: number
  ) => {
    addToCart({
      productId,
      name,
      quantity: 1,
      notes: `Carta: ${menu.name}`,
      price,
    });
    setAddedId(productId);
    setTimeout(() => setAddedId(null), 1200);
  };

  return (
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="menu-modal-title"
    >
      <div
        className="relative w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-[var(--surface)] border border-[var(--border-gold)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[var(--border)] bg-[var(--bg-secondary)]">
          <div className="flex flex-col gap-1.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[var(--gold-light)]">
              <span>{menu.type ? `Carta ${menu.type}` : "Carta de la Casa"}</span>
            </div>
            <h2
              id="menu-modal-title"
              className="font-[var(--font-display)] text-2xl sm:text-3xl font-normal text-[var(--text)] leading-tight capitalize"
            >
              {menu.name}
            </h2>
            {menu.description && (
              <p className="text-sm text-[var(--text-dim)] leading-relaxed">
                {menu.description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle de la carta"
            className="p-2 rounded-lg bg-[var(--surface-2)] hover:bg-[var(--surface-3)] text-[var(--text-dim)] hover:text-[var(--text)] transition-colors shrink-0 cursor-pointer"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {menu.categories?.length ? (
            menu.categories.map((cat) => {
              const items = (cat.products ?? []).filter(
                (entry) => entry.product && entry.available !== false && entry.product.available !== false
              );
              if (items.length === 0) return null;

              return (
                <div key={cat._id} className="space-y-3">
                  <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
                    <h3 className="font-[var(--font-display)] text-lg font-normal text-[var(--gold-light)] capitalize">
                      {cat.name}
                    </h3>
                    <span className="text-xs text-[var(--text-muted)] tabular-nums">
                      {items.length} {items.length === 1 ? "opción" : "opciones"}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {items.map((entry, idx) => {
                      const prod = entry.product!;
                      const customPrice = (entry as { price?: number }).price;
                      const finalPrice =
                        typeof customPrice === "number" && customPrice >= 0
                          ? customPrice
                          : prod.dynamicPrice ?? prod.price ?? 0;
                      const isAdded = addedId === prod._id;

                      return (
                        <div
                          key={prod._id ?? `${cat._id}-${idx}`}
                          className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] hover:border-[var(--border-gold)] transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {prod.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={prod.image}
                                alt={prod.name}
                                className="w-12 h-12 rounded-lg object-cover shrink-0 bg-[var(--bg)]"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-lg bg-[var(--gold-soft)] border border-[var(--border-gold)] flex items-center justify-center shrink-0 text-[var(--gold-light)]">
                                {prod.type === "drink" ? (
                                  <GlassWater size={18} aria-hidden="true" />
                                ) : (
                                  <UtensilsCrossed size={18} aria-hidden="true" />
                                )}
                              </div>
                            )}

                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[var(--text)] truncate capitalize">
                                {prod.name}
                              </p>
                              {prod.description && (
                                <p className="text-xs text-[var(--text-dim)] line-clamp-1">
                                  {prod.description}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span className="text-sm font-bold text-[var(--text)] tabular-nums">
                              {fmtPrice(finalPrice)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAdd(prod._id, prod.name, finalPrice)}
                              className={`inline-flex items-center gap-1 min-h-[34px] px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                                isAdded
                                  ? "bg-[var(--green-soft)] text-[var(--green-light)] border border-[var(--green-border)]"
                                  : "bg-[var(--gold)] text-[#110F0E] hover:brightness-105"
                              }`}
                            >
                              {isAdded ? <Check size={13} aria-hidden="true" /> : <Plus size={13} aria-hidden="true" />}
                              <span>{isAdded ? "Agregado" : "Agregar"}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-10 text-center text-sm text-[var(--text-dim)]">
              Esta carta aún no tiene productos asignados.
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-[var(--border)] bg-[var(--bg-secondary)] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-4 rounded-lg text-xs font-semibold text-[var(--text)] bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--border-strong)] transition-colors cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
