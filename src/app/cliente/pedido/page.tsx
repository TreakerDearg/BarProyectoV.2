"use client";

import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Send,
  Minus,
  Plus,
  Trash2,
  MapPin,
  Store,
  Sparkles,
  ArrowRight,
  Clock,
} from "lucide-react";

import { getPublicProducts, createOrder } from "@/lib/api/bartender";
import type { ProductPublicDTO } from "@/lib/types/api";
import { useClienteStore } from "@/stores/useClienteStore";
import { useOrdersStore } from "@/stores/useOrdersStore";
import {
  initSocket,
  joinUserRoom,
  onOrderStatus,
  onOrderCreated,
  onPricingChange,
  onProductAvailability,
} from "@/lib/realtime/socket";
import { useSocketReconnection } from "@/hooks/useSocketReconnection";
import type { OrderStatus } from "@/lib/realtime/types";
import { OrderStatusOverlay } from "@/components/cliente/OrderStatusOverlay/OrderStatusOverlay";
import { TableCodeGate } from "../carta/components/TableCodeGate";
import ui from "./pedido-ui.module.css";

type OrderStatusStr = "pending" | "in-progress" | "completed" | "cancelled";

function fmtPrice(n: number) {
  return n.toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  });
}

export default function PedidoPage() {
  const cart            = useClienteStore((s) => s.cart);
  const addToCart       = useClienteStore((s) => s.addToCart);
  const removeFromCart  = useClienteStore((s) => s.removeFromCart);
  const setLineQty      = useClienteStore((s) => s.setLineQty);
  const setLineNotes    = useClienteStore((s) => s.setLineNotes);
  const clearCart       = useClienteStore((s) => s.clearCart);
  const user            = useClienteStore((s) => s.user);
  const storeTableId    = useClienteStore((s) => s.tableId);
  const storeSessionId  = useClienteStore((s) => s.sessionId);
  const storeTableCode  = useClienteStore((s) => s.tableCode);
  const setTableSession = useClienteStore((s) => s.setTableSession);
  const clearTableSession = useClienteStore((s) => s.clearTableSession);
  const syncCartWithCatalog = useClienteStore((s) => s.syncCartWithCatalog);

  const updateOrderStatus = useOrdersStore((s) => s.updateOrderStatus);
  const orders            = useOrdersStore((s) => s.orders);

  const [products, setProducts]     = useState<ProductPublicDTO[]>([]);
  const [deliveryMode, setDeliveryMode] = useState<"table" | "bar">(
    storeSessionId ? "table" : "bar"
  );
  const [tipPercent, setTipPercent] = useState<number>(0);
  const [generalNotes, setGeneralNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err" | "info"; msg: string } | null>(null);

  const [currentOrderId, setCurrentOrderId]         = useState<string | null>(null);
  const [currentOrderStatus, setCurrentOrderStatus] = useState<OrderStatusStr | null>(null);
  const [overlayPhase, setOverlayPhase]             = useState<"pending" | "in-progress" | "completed" | null>(null);
  const shownPhasesRef = useRef<Set<string>>(new Set());

  useSocketReconnection();

  const currentOrderIdRef = useRef(currentOrderId);
  currentOrderIdRef.current = currentOrderId;

  const notify = useCallback(
    (type: "ok" | "err" | "info", msg: string, ms = 4000) => {
      setToast({ type, msg });
      setTimeout(() => setToast(null), ms);
    },
    []
  );

  const loadPublicProducts = useCallback(() => {
    getPublicProducts({ available: true, audience: "web" })
      .then((list) => {
        const safe = Array.isArray(list) ? list : [];
        setProducts(safe);
        syncCartWithCatalog(safe);
      })
      .catch(() => {});
  }, [syncCartWithCatalog]);

  useEffect(() => {
    loadPublicProducts();
  }, [loadPublicProducts]);

  useEffect(() => {
    initSocket();
    if (user?._id) joinUserRoom(user._id);

    const handleOrderEvent = (data: {
      order?: { id?: string | null; _id?: string; status: string; updatedAt?: string | null };
    }) => {
      const order = data.order;
      if (!order) return;
      const orderId = order.id ?? order._id;
      if (!orderId) return;
      updateOrderStatus(
        orderId,
        order.status as OrderStatus,
        order.updatedAt ?? new Date().toISOString()
      );
      if (orderId !== currentOrderIdRef.current) return;

      const newStatus = order.status as OrderStatusStr;
      setCurrentOrderStatus(newStatus);
      const overlayStatuses = ["pending", "in-progress", "completed"];
      const key = `${orderId}-${newStatus}`;
      if (overlayStatuses.includes(newStatus) && !shownPhasesRef.current.has(key)) {
        shownPhasesRef.current.add(key);
        setOverlayPhase(newStatus as "pending" | "in-progress" | "completed");
      }
    };

    const unsubStatus = onOrderStatus(handleOrderEvent);
    const unsubCreated = onOrderCreated(handleOrderEvent);
    const unsubAvailability = onProductAvailability((data) => {
      const productId = data.productId ?? data.id ?? data.product?._id ?? data.product?.id;
      if (!productId) return;
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, available: data.available } : p))
      );
    });
    const unsubPricing = onPricingChange(() => {
      loadPublicProducts();
    });

    return () => {
      unsubStatus();
      unsubCreated();
      unsubAvailability();
      unsubPricing();
    };
  }, [user, updateOrderStatus, loadPublicProducts]);

  const realtimeStatus = currentOrderId
    ? ((orders.get(currentOrderId)?.status as OrderStatusStr | undefined) ?? currentOrderStatus)
    : null;

  useEffect(() => {
    if (!realtimeStatus || !currentOrderId) return;
    const key = `${currentOrderId}-${realtimeStatus}`;
    if (
      !shownPhasesRef.current.has(key) &&
      ["pending", "in-progress", "completed"].includes(realtimeStatus)
    ) {
      shownPhasesRef.current.add(key);
      setOverlayPhase(realtimeStatus as "pending" | "in-progress" | "completed");
    }
  }, [realtimeStatus, currentOrderId]);

  const grossSubtotal = useMemo(
    () => cart.reduce((s, i) => s + (i.originalPrice ?? i.price) * i.quantity, 0),
    [cart]
  );
  const twoForOneSavings = useMemo(
    () =>
      cart.reduce(
        (s, i) =>
          i.promoType === "2X1" && i.quantity >= 2
            ? s + Math.floor(i.quantity / 2) * i.price
            : s,
        0
      ),
    [cart]
  );
  const subtotal = useMemo(
    () => Math.max(0, cart.reduce((s, i) => s + i.price * i.quantity, 0) - twoForOneSavings),
    [cart, twoForOneSavings]
  );
  const promoSavings = Math.max(0, grossSubtotal - subtotal);
  const tipAmount = Math.round(subtotal * (tipPercent / 100));
  const total = subtotal + tipAmount;
  const cartCount = useMemo(
    () => cart.reduce((s, i) => s + i.quantity, 0),
    [cart]
  );

  // 3 sugerencias rápidas que no están todavía en el carrito
  const quickSuggestions = useMemo(() => {
    const inCart = new Set(cart.map((c) => c.productId));
    return products.filter((p) => p.available !== false && !inCart.has(p.id)).slice(0, 3);
  }, [products, cart]);

  const hasMesa = Boolean(storeTableId && storeSessionId);
  const needsGate = deliveryMode === "table" && !hasMesa;

  async function handleSubmit() {
    if (!cart.length) return notify("err", "Tu pedido está vacío");
    if (needsGate) return notify("err", "Ingresá el código de tu mesa o elegí Retiro en Barra");

    try {
      setSubmitting(true);
      const notesCombined = [
        generalNotes.trim(),
        tipPercent > 0 ? `Propina sugerida: ${tipPercent}% (${fmtPrice(tipAmount)})` : "",
      ]
        .filter(Boolean)
        .join(" · ");

      const order = await createOrder({
        table:     deliveryMode === "table" ? (storeTableId ?? "") : "",
        sessionId: deliveryMode === "table" ? (storeSessionId ?? "") : "",
        audience:  "web",
        items:     cart.map((c) => ({
          product:  c.productId,
          quantity: c.quantity,
          notes:    c.notes || undefined,
        })),
        notes: notesCombined || undefined,
      });

      const createdOrderId =
        order?.id ?? (order as typeof order & { _id?: string })?._id;
      if (createdOrderId) {
        setCurrentOrderId(createdOrderId);
        setCurrentOrderStatus("pending");
        shownPhasesRef.current.add(`${createdOrderId}-pending`);
        setOverlayPhase("pending");
      }
      clearCart();
      setGeneralNotes("");
      const appliedDisc = Number(order?.discountTotal || 0);
      notify(
        "ok",
        appliedDisc > 0
          ? `¡Comanda enviada con ${fmtPrice(appliedDisc)} de ahorro aplicado!`
          : "¡Comanda enviada a barra y cocina!"
      );
    } catch (error: unknown) {
      notify(
        "err",
        error instanceof Error ? error.message : "No se pudo enviar el pedido"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className={ui.page}>
      <OrderStatusOverlay
        phase={overlayPhase}
        orderId={currentOrderId ?? undefined}
        onDismiss={() => setOverlayPhase(null)}
      />

      <div className={ui.container}>
        {/* Header Editorial */}
        <header className={ui.headerBar}>
          <div>
            <div className={ui.eyebrow}>
              <Sparkles size={12} /> Comanda Restobar
            </div>
            <h1 className={ui.pageTitle}>
              Revisá tu <span className={ui.pageTitleGold}>Pedido</span>
            </h1>
          </div>

          <div className={ui.modeBadge}>
            {deliveryMode === "table" && hasMesa ? (
              <>
                <MapPin size={14} />
                <span>Mesa conectada{storeTableCode ? ` · ${storeTableCode}` : ""}</span>
              </>
            ) : (
              <>
                <Store size={14} />
                <span>Retiro en Barra</span>
              </>
            )}
          </div>
        </header>

        {toast && (
          <div
            className={`${ui.toast} ${
              toast.type === "ok"
                ? ui.toastOk
                : toast.type === "err"
                ? ui.toastErr
                : ui.toastInfo
            }`}
            role="status"
          >
            {toast.type === "ok" ? (
              <CheckCircle2 size={17} />
            ) : (
              <AlertCircle size={17} />
            )}
            <span>{toast.msg}</span>
          </div>
        )}

        {/* Layout Split 60 / 40 */}
        <div className={ui.splitGrid}>
          {/* Columna Izquierda: Entrega + Ítems + Sugerencias */}
          <div className={ui.leftCol}>
            {/* Modo de Entrega */}
            <section className={ui.card}>
              <div className={ui.cardHeader}>
                <h2 className={ui.cardTitle}>
                  <MapPin size={16} className="text-[#F0B429]" />
                  ¿Dónde recibís tu comanda?
                </h2>
              </div>

              <div className={ui.deliveryGrid}>
                <button
                  type="button"
                  onClick={() => setDeliveryMode("table")}
                  className={`${ui.deliveryOption} ${
                    deliveryMode === "table" ? ui.deliveryOptionActive : ""
                  }`}
                >
                  <div className={ui.deliveryIcon}>
                    <MapPin size={17} />
                  </div>
                  <div>
                    <p className={ui.deliveryTitle}>En mi Mesa</p>
                    <p className={ui.deliverySub}>
                      {hasMesa
                        ? `Conectada (código ${storeTableCode ?? "activo"})`
                        : "Ingresá el código de 3 dígitos"}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setDeliveryMode("bar")}
                  className={`${ui.deliveryOption} ${
                    deliveryMode === "bar" ? ui.deliveryOptionActive : ""
                  }`}
                >
                  <div className={ui.deliveryIcon}>
                    <Store size={17} />
                  </div>
                  <div>
                    <p className={ui.deliveryTitle}>Retiro en Barra</p>
                    <p className={ui.deliverySub}>Sin esperar mesa asignada</p>
                  </div>
                </button>
              </div>

              {needsGate && (
                <TableCodeGate
                  onUnlocked={() => {
                    notify("ok", "Mesa conectada con éxito");
                  }}
                  onSkip={() => setDeliveryMode("bar")}
                />
              )}

              {deliveryMode === "table" && hasMesa && (
                <button
                  type="button"
                  onClick={() => clearTableSession()}
                  className="self-start text-xs text-[#94A3B8] hover:text-[#F0B429] underline cursor-pointer bg-transparent border-0 p-0"
                >
                  Cambiar código de mesa
                </button>
              )}
            </section>

            {/* Productos en el Pedido */}
            <section className={ui.card}>
              <div className={ui.cardHeader}>
                <h2 className={ui.cardTitle}>
                  <ShoppingBag size={16} className="text-[#F0B429]" />
                  Productos en tu pedido ({cartCount})
                </h2>
                {cart.length > 0 && (
                  <Link
                    href="/cliente/carta"
                    className="text-xs font-semibold text-[#F0B429] hover:underline"
                  >
                    + Seguir agregando
                  </Link>
                )}
              </div>

              {cart.length === 0 ? (
                <div className={ui.emptyBox}>
                  <div className={ui.emptyIcon}>
                    <ShoppingBag size={26} />
                  </div>
                  <h3 className={ui.emptyTitle}>Tu comanda está vacía</h3>
                  <p className={ui.emptySub}>
                    Explorá nuestra carta de cócteles de autor y cocina de fuegos para empezar tu pedido.
                  </p>
                  <Link href="/cliente/carta" className={ui.emptyBtn}>
                    <span>Explorar la Carta</span>
                    <ArrowRight size={15} />
                  </Link>
                </div>
              ) : (
                <div className={ui.cartList}>
                  {cart.map((item) => (
                    <div key={item.productId} className={ui.cartItem}>
                      <div className={ui.cartItemTop}>
                        <div className={ui.cartItemInfo}>
                          <p className={ui.cartItemName}>
                            {item.name}
                            {item.promoLabel && (
                              <span className="ml-2 text-[11px] font-bold text-[#3FB950]">
                                {item.promoLabel}
                              </span>
                            )}
                          </p>
                          <p className={ui.cartItemUnit}>
                            {fmtPrice(item.price)} c/u
                            {(item.originalPrice ?? item.price) > item.price && (
                              <span className="ml-1.5 line-through text-[#64748B]">
                                {fmtPrice(item.originalPrice ?? item.price)}
                              </span>
                            )}
                            {" · Subtotal "}
                            <strong style={{ color: "#F0B429" }}>
                              {fmtPrice(item.price * item.quantity)}
                            </strong>
                          </p>
                        </div>

                        <div className={ui.cartControls}>
                          <button
                            type="button"
                            className={ui.qtyBtn}
                            onClick={() =>
                              item.quantity <= 1
                                ? removeFromCart(item.productId)
                                : setLineQty(item.productId, item.quantity - 1)
                            }
                            aria-label={`Quitar una unidad de ${item.name}`}
                          >
                            <Minus size={13} />
                          </button>
                          <span className={ui.qtyVal}>{item.quantity}</span>
                          <button
                            type="button"
                            className={`${ui.qtyBtn} ${ui.qtyBtnPlus}`}
                            onClick={() => setLineQty(item.productId, item.quantity + 1)}
                            aria-label={`Sumar una unidad de ${item.name}`}
                          >
                            <Plus size={13} />
                          </button>
                          <button
                            type="button"
                            className={ui.trashBtn}
                            onClick={() => removeFromCart(item.productId)}
                            aria-label={`Eliminar ${item.name}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      <input
                        type="text"
                        value={item.notes}
                        onChange={(e) => setLineNotes(item.productId, e.target.value)}
                        placeholder="Nota para barra o cocina (ej. sin hielo, punto jugoso)..."
                        className={ui.noteInput}
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Sugerencias rápidas de la barra */}
            {quickSuggestions.length > 0 && (
              <section className={ui.card}>
                <div className={ui.cardHeader}>
                  <h2 className={ui.cardTitle}>
                    <Sparkles size={16} className="text-[#F0B429]" />
                    ¿Sumás algo más?
                  </h2>
                </div>
                <div className={ui.upsellGrid}>
                  {quickSuggestions.map((p) => {
                    const listPrice = p.multiplierPrice ?? p.price ?? 0;
                    const effPrice = p.dynamicPrice ?? p.price ?? 0;
                    const ap = p.activePromotion;
                    const promoLabel = ap
                      ? ap.type === "PERCENT"
                        ? `-${ap.value}%`
                        : ap.type === "FLAT"
                          ? `-$${ap.value}`
                          : ap.type === "2X1"
                            ? "2×1"
                            : "Promo"
                      : undefined;
                    return (
                      <div key={p.id} className={ui.upsellItem}>
                        <p className={ui.upsellName}>{p.name}</p>
                        <div className={ui.upsellFooter}>
                          <span className={ui.upsellPrice}>
                            {fmtPrice(effPrice)}
                            {effPrice < listPrice && (
                              <span className="ml-1 text-[10px] line-through text-[#64748B]">
                                {fmtPrice(listPrice)}
                              </span>
                            )}
                          </span>
                          <button
                            type="button"
                            className={ui.upsellAddBtn}
                            onClick={() => {
                              addToCart({
                                productId: p.id,
                                name: p.name,
                                quantity: 1,
                                notes: "",
                                price: effPrice,
                                originalPrice: listPrice,
                                promoType: ap?.type,
                                promoName: ap?.name,
                                promoLabel,
                              });
                              notify("info", `${p.name} sumado`, 1400);
                            }}
                          >
                            + Sumar
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>

          {/* Columna Derecha Sticky: Resumen + Confirmación + Estado en Vivo */}
          <aside className={ui.rightCol}>
            <div className={ui.card}>
              <div className={ui.cardHeader}>
                <h2 className={ui.cardTitle}>Resumen de Cuenta</h2>
                <span className="inline-flex items-center gap-1 text-xs text-[#94A3B8]">
                  <Clock size={12} className="text-[#F0B429]" /> ~12–15 min
                </span>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#94A3B8] mb-2">
                  Propina para el servicio
                </p>
                <div className={ui.tipRow}>
                  {[0, 5, 10, 15].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setTipPercent(pct)}
                      className={`${ui.tipBtn} ${
                        tipPercent === pct ? ui.tipBtnActive : ""
                      }`}
                    >
                      {pct === 0 ? "Sin" : `${pct}%`}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#94A3B8] mb-1.5">
                  Notas generales (opcional)
                </p>
                <input
                  type="text"
                  value={generalNotes}
                  onChange={(e) => setGeneralNotes(e.target.value)}
                  placeholder="Alergias, cubiertos o indicación especial..."
                  className={ui.noteInput}
                />
              </div>

              <div className={ui.summaryLines}>
                <div className={ui.summaryRow}>
                  <span>Subtotal ({cartCount} ítems)</span>
                  <span>{fmtPrice(grossSubtotal)}</span>
                </div>
                {promoSavings > 0 && (
                  <div className={ui.summaryRow} style={{ color: "#3FB950" }}>
                    <span>Descuentos y promociones</span>
                    <span>-{fmtPrice(promoSavings)}</span>
                  </div>
                )}
                {tipAmount > 0 && (
                  <div className={ui.summaryRow}>
                    <span>Propina ({tipPercent}%)</span>
                    <span>{fmtPrice(tipAmount)}</span>
                  </div>
                )}
              </div>

              <div className={ui.totalRow}>
                <span className={ui.totalLabel}>Total a pagar</span>
                <span className={ui.totalVal}>{fmtPrice(total)}</span>
              </div>

              <button
                type="button"
                disabled={submitting || cart.length === 0 || needsGate}
                onClick={handleSubmit}
                className={ui.submitBtn}
              >
                {submitting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Enviando a barra...</span>
                  </>
                ) : (
                  <>
                    <Send size={16} />
                    <span>Enviar Comanda · {fmtPrice(total)}</span>
                  </>
                )}
              </button>
            </div>

            {currentOrderId && (
              <div className={ui.card}>
                <div className={ui.cardHeader}>
                  <h2 className={ui.cardTitle}>Estado en Tiempo Real</h2>
                  <span className="text-xs font-bold text-[#F0B429]">
                    #{currentOrderId.slice(-4).toUpperCase()}
                  </span>
                </div>
                <div className={ui.statusSteps}>
                  {(
                    [
                      { key: "pending", label: "Recibido" },
                      { key: "in-progress", label: "Preparando" },
                      { key: "completed", label: "Listo" },
                    ] as const
                  ).map((st) => (
                    <div
                      key={st.key}
                      className={`${ui.stepPill} ${
                        realtimeStatus === st.key ? ui.stepPillActive : ""
                      }`}
                    >
                      {st.label}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}
