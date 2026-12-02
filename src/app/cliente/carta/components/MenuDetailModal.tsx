"use client";

import { useEffect, useState } from "react";
import { X, UtensilsCrossed, Plus, Check, Sparkles, GlassWater } from "lucide-react";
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
      notes: `Menú: ${menu.name}`,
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
        className="relative w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-[#0F141C] border border-[#F0B429]/30 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-white/10 bg-[#090C10]/80">
          <div className="flex flex-col gap-1.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#F0B429]">
              <Sparkles size={12} />
              <span>{menu.type ? `Menú ${menu.type}` : "Menú de la Casa"}</span>
            </div>
            <h2
              id="menu-modal-title"
              className="text-xl sm:text-2xl font-bold text-[#F8FAFC] leading-tight"
            >
              {menu.name}
            </h2>
            {menu.description && (
              <p className="text-sm text-[#94A3B8] leading-relaxed">
                {menu.description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle del menú"
            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-[#94A3B8] hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body scrolleable con categorías y productos del menú */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {menu.categories?.length ? (
            menu.categories.map((cat) => {
              const items = (cat.products ?? []).filter(
                (entry) => entry.product && entry.available !== false && entry.product.available !== false
              );
              if (items.length === 0) return null;

              return (
                <div key={cat._id} className="space-y-3">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-[#F0B429]">
                      {cat.name}
                    </h3>
                    <span className="text-xs text-[#94A3B8]">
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
                          className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#131922] border border-white/5 hover:border-[#F0B429]/25 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {prod.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={prod.image}
                                alt={prod.name}
                                className="w-12 h-12 rounded-lg object-cover shrink-0 bg-[#090C10]"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-lg bg-[#090C10] border border-white/10 flex items-center justify-center shrink-0 text-[#F0B429]/70">
                                {prod.type === "drink" ? (
                                  <GlassWater size={18} />
                                ) : (
                                  <UtensilsCrossed size={18} />
                                )}
                              </div>
                            )}

                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#F8FAFC] truncate capitalize">
                                {prod.name}
                              </p>
                              {prod.description && (
                                <p className="text-xs text-[#94A3B8] line-clamp-1">
                                  {prod.description}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span className="text-sm font-bold text-[#F0B429]">
                              {fmtPrice(finalPrice)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAdd(prod._id, prod.name, finalPrice)}
                              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                                isAdded
                                  ? "bg-[#3FB950]/20 text-[#3FB950] border border-[#3FB950]/50"
                                  : "bg-[#F0B429] text-[#090C10] hover:bg-[#F7C948]"
                              }`}
                            >
                              {isAdded ? <Check size={13} /> : <Plus size={13} />}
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
            <div className="py-10 text-center text-sm text-[#94A3B8]">
              Este menú aún no tiene productos asignados.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-white/10 bg-[#090C10]/90 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-[#F8FAFC] bg-white/10 hover:bg-white/15 transition-colors cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
