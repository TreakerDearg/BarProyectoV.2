"use client";

import Link from "next/link";
import { ShoppingBag, Plus, Minus, Trash2, ArrowRight, Sparkles } from "lucide-react";
import { useClienteStore } from "@/stores/useClienteStore";

function fmtPrice(n: number): string {
  return n.toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  });
}

export function LiveOrderSidebar() {
  const cart           = useClienteStore((s) => s.cart);
  const setLineQty     = useClienteStore((s) => s.setLineQty);
  const removeFromCart = useClienteStore((s) => s.removeFromCart);

  const totalItems = cart.reduce((acc, l) => acc + l.quantity, 0);
  const subtotal   = cart.reduce((acc, l) => acc + l.price * l.quantity, 0);

  return (
    <aside className="space-y-4" aria-label="Resumen de tu comanda">
      {/* ── Panel de Comanda en Vivo ───────────────────────────────── */}
      <div className="rounded-2xl bg-[#0F141C] border border-white/10 p-5 shadow-xl">
        <div className="flex items-center justify-between pb-3.5 mb-3.5 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#F0B429]/15 border border-[#F0B429]/30 flex items-center justify-center text-[#F0B429]">
              <ShoppingBag size={16} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#F8FAFC] leading-tight">
                Tu Comanda
              </h2>
              <p className="text-[11px] text-[#94A3B8]">
                {totalItems === 0
                  ? "Aún sin productos"
                  : `${totalItems} ${totalItems === 1 ? "ítem" : "ítems"} en mesa`}
              </p>
            </div>
          </div>

          {totalItems > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-[#F0B429]/15 text-[#F0B429] text-xs font-bold">
              {totalItems}
            </span>
          )}
        </div>

        {cart.length === 0 ? (
          <div className="py-6 text-center space-y-2">
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              Tocá <strong className="text-[#F0B429]">+ Agregar</strong> en cualquier cóctel o plato para armar tu pedido en vivo.
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-2.5 max-h-[290px] overflow-y-auto pr-1">
              {cart.map((line) => (
                <div
                  key={line.productId}
                  className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-[#131922] border border-white/5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#F8FAFC] truncate capitalize">
                      {line.name}
                    </p>
                    <p className="text-[11px] font-bold text-[#F0B429]">
                      {fmtPrice(line.price * line.quantity)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        line.quantity <= 1
                          ? removeFromCart(line.productId)
                          : setLineQty(line.productId, line.quantity - 1)
                      }
                      aria-label={`Quitar una unidad de ${line.name}`}
                      className="w-6 h-6 rounded-md bg-white/5 hover:bg-white/10 text-[#CBD5E1] flex items-center justify-center cursor-pointer"
                    >
                      {line.quantity <= 1 ? <Trash2 size={11} /> : <Minus size={11} />}
                    </button>

                    <span className="text-xs font-bold text-[#F8FAFC] min-w-[16px] text-center">
                      {line.quantity}
                    </span>

                    <button
                      type="button"
                      onClick={() => setLineQty(line.productId, line.quantity + 1)}
                      aria-label={`Agregar una unidad de ${line.name}`}
                      className="w-6 h-6 rounded-md bg-[#F0B429]/15 hover:bg-[#F0B429]/30 text-[#F0B429] flex items-center justify-center cursor-pointer"
                    >
                      <Plus size={11} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-3.5 border-t border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#94A3B8]">Subtotal estimado</span>
                <span className="text-base font-extrabold text-[#F0B429]">
                  {fmtPrice(subtotal)}
                </span>
              </div>

              <Link
                href="/cliente/pedido"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#F0B429] hover:bg-[#F7C948] text-[#090C10] text-xs font-extrabold transition-colors whitespace-nowrap"
              >
                <span>Confirmar Pedido</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </>
        )}
      </div>

      {/* ── Acceso Interactivo a Ruleta Nebula ─────────────────────── */}
      <Link
        href="/cliente/ruleta"
        className="block rounded-2xl bg-gradient-to-br from-[#F0B429]/12 via-[#0F141C] to-[#0F141C] border border-[#F0B429]/30 hover:border-[#F0B429]/60 p-4 transition-all group"
      >
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#F0B429]/15 border border-[#F0B429]/35 flex items-center justify-center text-[#F0B429] shrink-0">
            <Sparkles size={17} />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-[#F0B429]">
              ¿No sabés qué elegir?
            </p>
            <p className="text-sm font-bold text-[#F8FAFC] group-hover:text-[#F0B429] transition-colors">
              Girá la Ruleta Nebula
            </p>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              Dejá que la barra elija tu próximo trago y desbloqueá premios al instante.
            </p>
          </div>
        </div>
      </Link>
    </aside>
  );
}
