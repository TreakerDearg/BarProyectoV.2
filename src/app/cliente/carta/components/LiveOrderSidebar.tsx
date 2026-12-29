"use client";

import Link from "next/link";
import { ShoppingBag, Plus, Minus, Trash2, ArrowRight, Sparkles } from "lucide-react";
import { useClienteStore } from "@/stores/useClienteStore";
import styles from "./LiveOrderSidebar.module.css";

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
  const grossSubtotal = cart.reduce(
    (acc, l) => acc + (l.originalPrice ?? l.price) * l.quantity,
    0
  );
  const twoForOneSavings = cart.reduce(
    (acc, l) =>
      l.promoType === "2X1" && l.quantity >= 2
        ? acc + Math.floor(l.quantity / 2) * l.price
        : acc,
    0
  );
  const subtotal = Math.max(
    0,
    cart.reduce((acc, l) => acc + l.price * l.quantity, 0) - twoForOneSavings
  );
  const totalSavings = Math.max(0, grossSubtotal - subtotal);

  return (
    <aside className={styles.sidebar} aria-label="Resumen de tu comanda">
      {/* Panel de Comanda en Vivo */}
      <div className={styles.card}>
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <div className={styles.iconBox}>
              <ShoppingBag size={16} />
            </div>
            <div>
              <h2 className={styles.title}>Tu Comanda</h2>
              <p className={styles.subtitle}>
                {totalItems === 0
                  ? "Aún sin productos"
                  : `${totalItems} ${totalItems === 1 ? "ítem" : "ítems"} en mesa`}
              </p>
            </div>
          </div>

          {totalItems > 0 && (
            <span className={styles.countBadge}>{totalItems}</span>
          )}
        </div>

        {cart.length === 0 ? (
          <p className={styles.emptyText}>
            Tocá <strong style={{ color: "#F0B429" }}>+ Agregar</strong> en cualquier cóctel o plato para armar tu pedido en vivo.
          </p>
        ) : (
          <>
            <div className={styles.itemsList}>
              {cart.map((line) => (
                <div key={line.productId} className={styles.itemRow}>
                  <div className={styles.itemInfo}>
                    <p className={styles.itemName}>
                      {line.name}
                      {line.promoLabel && (
                        <span style={{ marginLeft: 6, color: "#3FB950", fontSize: "0.7rem", fontWeight: 700 }}>
                          {line.promoLabel}
                        </span>
                      )}
                    </p>
                    <p className={styles.itemPrice}>
                      {fmtPrice(line.price * line.quantity)}
                      {(line.originalPrice ?? line.price) > line.price && (
                        <span style={{ marginLeft: 6, color: "#64748B", textDecoration: "line-through", fontWeight: 500 }}>
                          {fmtPrice((line.originalPrice ?? line.price) * line.quantity)}
                        </span>
                      )}
                    </p>
                  </div>

                  <div className={styles.qtyControls}>
                    <button
                      type="button"
                      onClick={() =>
                        line.quantity <= 1
                          ? removeFromCart(line.productId)
                          : setLineQty(line.productId, line.quantity - 1)
                      }
                      aria-label={`Quitar una unidad de ${line.name}`}
                      className={styles.qtyBtn}
                    >
                      {line.quantity <= 1 ? <Trash2 size={11} /> : <Minus size={11} />}
                    </button>

                    <span className={styles.qtyVal}>{line.quantity}</span>

                    <button
                      type="button"
                      onClick={() => setLineQty(line.productId, line.quantity + 1)}
                      aria-label={`Agregar una unidad de ${line.name}`}
                      className={`${styles.qtyBtn} ${styles.qtyBtnPlus}`}
                    >
                      <Plus size={11} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className={styles.footer}>
              {totalSavings > 0 && (
                <div className={styles.subtotalRow} style={{ color: "#3FB950", fontSize: "0.76rem", marginBottom: "0.25rem" }}>
                  <span>Ahorro por promociones</span>
                  <span>-{fmtPrice(totalSavings)}</span>
                </div>
              )}
              <div className={styles.subtotalRow}>
                <span className={styles.subtotalLabel}>Total estimado</span>
                <span className={styles.subtotalValue}>{fmtPrice(subtotal)}</span>
              </div>

              <Link href="/cliente/pedido" className={styles.confirmBtn}>
                <span>Confirmar Pedido</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </>
        )}
      </div>

      {/* Acceso Interactivo a Ruleta Nebula */}
      <Link href="/cliente/ruleta" className={styles.rouletteCard}>
        <div className={styles.iconBox}>
          <Sparkles size={17} />
        </div>
        <div>
          <p className={styles.rouletteEyebrow}>¿No sabés qué elegir?</p>
          <p className={styles.rouletteTitle}>Girá la Ruleta Nebula</p>
          <p className={styles.rouletteDesc}>
            Dejá que la barra elija tu próximo trago y desbloqueá premios al instante.
          </p>
        </div>
      </Link>
    </aside>
  );
}
