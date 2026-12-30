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
  ArrowRight,
  ReceiptText,
  UtensilsCrossed,
} from "lucide-react";

import { getPublicProducts, createOrder, getWebShowcase } from "@/lib/api/bartender";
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
import {
  OrderStatusOverlay,
  type OrderOverlayPhase,
  type OrderReceiptData,
} from "@/components/cliente/OrderStatusOverlay/OrderStatusOverlay";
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
  const clearTableSession = useClienteStore((s) => s.clearTableSession);
  const syncCartWithCatalog = useClienteStore((s) => s.syncCartWithCatalog);

  const updateOrderStatus = useOrdersStore((s) => s.updateOrderStatus);
  const orders            = useOrdersStore((s) => s.orders);

  const [products, setProducts]             = useState<ProductPublicDTO[]>([]);
  const [suggestedTipPct, setSuggestedTipPct] = useState<number>(10);
  const [deliveryMode, setDeliveryMode]     = useState<"table" | "bar">(
    storeSessionId ? "table" : "bar"
  );
  const [tipPercent, setTipPercent]         = useState<number>(0);
  const [generalNotes, setGeneralNotes]     = useState("");
  const [submitting, setSubmitting]         = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err" | "info"; msg: string } | null>(null);

  const [currentOrderId, setCurrentOrderId]         = useState<string | null>(null);
  const [currentOrderStatus, setCurrentOrderStatus] = useState<OrderStatusStr | null>(null);
  const [overlayPhase, setOverlayPhase]             = useState<OrderOverlayPhase | null>(null);
  const [lastReceipt, setLastReceipt]               = useState<OrderReceiptData | null>(null);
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
    let alive = true;
    getWebShowcase()
      .then((data) => {
        const rawTip = data?.pos?.suggestedTipPercent;
        if (alive && typeof rawTip === "number" && Number.isFinite(rawTip) && rawTip >= 0) {
          setSuggestedTipPct(Math.round(rawTip));
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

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

  const tipOptions = useMemo(() => {
    const base = new Set<number>([0, 5, 10, 15]);
    if (suggestedTipPct > 0 && suggestedTipPct <= 50) {
      base.add(suggestedTipPct);
    }
    return Array.from(base).sort((a, b) => a - b);
  }, [suggestedTipPct]);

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

  const quickSuggestions = useMemo(() => {
    const inCart = new Set(cart.map((c) => c.productId));
    return products.filter((p) => p.available !== false && !inCart.has(p.id)).slice(0, 3);
  }, [products, cart]);

  const hasMesa = Boolean(storeTableId && storeSessionId);
  const needsGate = deliveryMode === "table" && !hasMesa;

  async function handleSubmit() {
    if (!cart.length) return notify("err", "Tu pedido está vacío");
    if (needsGate) return notify("err", "Ingresá el código de tu mesa o elegí Retiro en Barra");

    const receiptSnapshot: OrderReceiptData = {
      createdAt: new Date().toISOString(),
      deliveryMode,
      tableCode: deliveryMode === "table" ? storeTableCode : null,
      items: cart.map((c) => ({
        name: c.name,
        quantity: c.quantity,
        price: c.price,
      })),
      subtotal: grossSubtotal,
      discountTotal: promoSavings,
      tipAmount,
      total,
    };

    try {
      setSubmitting(true);
      setLastReceipt(receiptSnapshot);
      setOverlayPhase("sending");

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
      const appliedDisc = Number(order?.discountTotal || 0);
      const finalDiscount = appliedDisc > 0 ? appliedDisc : promoSavings;

      setLastReceipt({
        ...receiptSnapshot,
        orderId: createdOrderId,
        discountTotal: finalDiscount,
        total: Math.max(0, grossSubtotal - finalDiscount) + tipAmount,
        createdAt: new Date().toISOString(),
      });

      if (createdOrderId) {
        setCurrentOrderId(createdOrderId);
        setCurrentOrderStatus("pending");
        shownPhasesRef.current.add(`${createdOrderId}-pending`);
      }
      setOverlayPhase("pending");
      clearCart();
      setGeneralNotes("");
      notify(
        "ok",
        appliedDisc > 0
          ? `Comanda enviada con ${fmtPrice(appliedDisc)} de ahorro aplicado`
          : "Comanda enviada a barra y cocina"
      );
    } catch (error: unknown) {
      setOverlayPhase(null);
      notify(
        "err",
        error instanceof Error ? error.message : "No se pudo enviar el pedido"
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleReopenReceipt() {
    if (!currentOrderId) return;
    const status = realtimeStatus;
    const nextPhase: OrderOverlayPhase =
      status === "completed"
        ? "completed"
        : status === "in-progress"
        ? "in-progress"
        : "pending";
    setOverlayPhase(nextPhase);
  }

  return (
    <main className={ui.page}>
      <OrderStatusOverlay
        phase={overlayPhase}
        orderId={currentOrderId ?? undefined}
        receipt={lastReceipt}
        onDismiss={() => setOverlayPhase(null)}
      />

      <div className={ui.container}>
        <header className={ui.headerBar}>
          <div>
            <div className={ui.eyebrow}>
              <UtensilsCrossed size={12} aria-hidden="true" /> Comanda Restobar
            </div>
            <h1 className={ui.pageTitle}>
              Revisá tu <span className={ui.pageTitleGold}>Pedido</span>
            </h1>
          </div>

          <div className={ui.modeBadge}>
            {deliveryMode === "table" && hasMesa ? (
              <>
                <MapPin size={14} aria-hidden="true" />
                <span>Mesa conectada{storeTableCode ? ` · ${storeTableCode}` : ""}</span>
              </>
            ) : (
              <>
                <Store size={14} aria-hidden="true" />
                <span>Retiro en barra</span>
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
              <CheckCircle2 size={17} aria-hidden="true" />
            ) : (
              <AlertCircle size={17} aria-hidden="true" />
            )}
            <span>{toast.msg}</span>
          </div>
        )}

        <div className={ui.splitGrid}>
          <div className={ui.leftCol}>
            {/* Modo de entrega */}
            <section className={ui.card}>
              <div className={ui.cardHeader}>
                <h2 className={ui.cardTitle}>
                  <MapPin size={16} className={ui.cardIcon} aria-hidden="true" />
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
                    <MapPin size={17} aria-hidden="true" />
                  </div>
                  <div>
                    <p className={ui.deliveryTitle}>En mi mesa</p>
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
                    <Store size={17} aria-hidden="true" />
                  </div>
                  <div>
                    <p className={ui.deliveryTitle}>Retiro en barra</p>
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
                  className={ui.changeCodeBtn}
                >
                  Cambiar código de mesa
                </button>
              )}
            </section>

            {/* Productos en el pedido */}
            <section className={ui.card}>
              <div className={ui.cardHeader}>
                <h2 className={ui.cardTitle}>
                  <ShoppingBag size={16} className={ui.cardIcon} aria-hidden="true" />
                  Productos en tu pedido ({cartCount})
                </h2>
                {cart.length > 0 && (
                  <Link href="/cliente/carta" className={ui.addMoreLink}>
                    + Seguir agregando
                  </Link>
                )}
              </div>

              {cart.length === 0 ? (
                <div className={ui.emptyBox}>
                  <div className={ui.emptyIcon}>
                    <ShoppingBag size={24} aria-hidden="true" />
                  </div>
                  <h3 className={ui.emptyTitle}>Tu comanda está vacía</h3>
                  <p className={ui.emptySub}>
                    Explorá nuestra carta de barra y cocina para armar tu próximo pedido.
                  </p>
                  <Link href="/cliente/carta" className={ui.emptyBtn}>
                    <span>Explorar la carta</span>
                    <ArrowRight size={15} aria-hidden="true" />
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
                              <span className={ui.promoBadgeInline}>{item.promoLabel}</span>
                            )}
                          </p>
                          <p className={ui.cartItemUnit}>
                            {fmtPrice(item.price)} c/u
                            {(item.originalPrice ?? item.price) > item.price && (
                              <span className={ui.strikeText}>
                                {fmtPrice(item.originalPrice ?? item.price)}
                              </span>
                            )}
                            {" · Subtotal "}
                            <strong className={ui.subtotalHighlight}>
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

            {/* Sugerencias rápidas */}
            {quickSuggestions.length > 0 && (
              <section className={ui.card}>
                <div className={ui.cardHeader}>
                  <h2 className={ui.cardTitle}>¿Sumás algo más?</h2>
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
                            ? "2x1"
                            : "Promo"
                      : undefined;
                    return (
                      <div key={p.id} className={ui.upsellItem}>
                        <p className={ui.upsellName}>{p.name}</p>
                        <div className={ui.upsellFooter}>
                          <span className={ui.upsellPrice}>
                            {fmtPrice(effPrice)}
                            {effPrice < listPrice && (
                              <span className={ui.upsellStrike}>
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

          {/* Columna derecha sticky */}
          <aside className={ui.rightCol}>
            <div className={ui.card}>
              <div className={ui.cardHeader}>
                <h2 className={ui.cardTitle}>Resumen de cuenta</h2>
              </div>

              <div>
                <div className={ui.fieldHeaderRow}>
                  <p className={ui.fieldLabel}>Propina para el servicio</p>
                  {suggestedTipPct > 0 && (
                    <span className={ui.suggestedHint}>
                      Sugerida: {suggestedTipPct}%
                    </span>
                  )}
                </div>
                <div
                  className={ui.tipRow}
                  style={{ gridTemplateColumns: `repeat(${tipOptions.length}, minmax(0, 1fr))` }}
                >
                  {tipOptions.map((pct) => {
                    const isSuggested = pct > 0 && pct === suggestedTipPct;
                    return (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setTipPercent(pct)}
                        className={`${ui.tipBtn} ${
                          tipPercent === pct ? ui.tipBtnActive : ""
                        } ${isSuggested && tipPercent !== pct ? ui.tipBtnSuggested : ""}`}
                      >
                        {pct === 0 ? "Sin" : `${pct}%`}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className={ui.fieldLabel}>Notas generales (opcional)</p>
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
                  <span>Subtotal ({cartCount} {cartCount === 1 ? "ítem" : "ítems"})</span>
                  <span>{fmtPrice(grossSubtotal)}</span>
                </div>
                {promoSavings > 0 && (
                  <div className={`${ui.summaryRow} ${ui.summarySavings}`}>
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
                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                    <span>Enviando comanda...</span>
                  </>
                ) : (
                  <>
                    <Send size={16} aria-hidden="true" />
                    <span>Enviar comanda · {fmtPrice(total)}</span>
                  </>
                )}
              </button>
            </div>

            {currentOrderId && (
              <div className={ui.card}>
                <div className={ui.cardHeader}>
                  <h2 className={ui.cardTitle}>Estado en tiempo real</h2>
                  <span className={ui.orderCodeTag}>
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
                      } ${
                        st.key === "completed" && realtimeStatus === "completed"
                          ? ui.stepPillDone
                          : ""
                      }`}
                    >
                      {st.label}
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleReopenReceipt}
                  className={ui.viewTicketBtn}
                >
                  <ReceiptText size={15} aria-hidden="true" />
                  <span>Ver ticket</span>
                </button>
              </div>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}
