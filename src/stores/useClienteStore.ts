"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AuthUser, CartLine, ProductPublicDTO } from "@/lib/types/api";

type State = {
  token:     string | null;
  user:      AuthUser | null;
  tableId:   string | null;
  sessionId: string | null;
  /** Código de 3 dígitos generado al abrir la mesa en el Desktop */
  tableCode: string | null;
  cart:      CartLine[];

  setAuth:           (token: string, user: AuthUser) => void;
  logout:            () => void;
  setTableSession:   (tableId: string, sessionId: string, tableCode?: string) => void;
  clearTableSession: () => void;
  addToCart:         (line: Omit<CartLine, "quantity"> & { quantity?: number }) => void;
  removeFromCart:    (productId: string) => void;
  setLineQty:        (productId: string, quantity: number) => void;
  setLineNotes:      (productId: string, notes: string) => void;
  clearCart:         () => void;
  updateLinePrice:   (productId: string, price: number) => void;
  syncCartWithCatalog: (products: ProductPublicDTO[]) => void;
};

export const useClienteStore = create<State>()(
  persist(
    (set, get) => ({
      token:     null,
      user:      null,
      tableId:   null,
      sessionId: null,
      tableCode: null,
      cart:      [],

      setAuth: (token, user) =>
        set({ token, user, tableId: null, sessionId: null, tableCode: null, cart: [] }),

      logout: () =>
        set({ token: null, user: null, tableId: null, sessionId: null, tableCode: null, cart: [] }),

      setTableSession: (tableId, sessionId, tableCode) =>
        set({ tableId, sessionId, tableCode: tableCode ?? null }),

      clearTableSession: () =>
        set({ tableId: null, sessionId: null, tableCode: null }),

      addToCart: ({
        productId,
        name,
        quantity = 1,
        notes = "",
        price,
        originalPrice,
        promoType,
        promoLabel,
        promoName,
      }) => {
        if (!productId?.trim())  { console.warn("[addToCart] productId vacío"); return; }
        if (!name?.trim())       { console.warn("[addToCart] name vacío");      return; }
        if (quantity <= 0)       { console.warn("[addToCart] quantity ≤ 0");    return; }
        if (price < 0)           { console.warn("[addToCart] price negativo");  return; }

        const cart = [...get().cart];
        const i = cart.findIndex((l) => l.productId === productId);
        if (i >= 0) {
          cart[i] = {
            ...cart[i],
            quantity: cart[i].quantity + quantity,
            notes: notes || cart[i].notes,
            price,
            originalPrice: originalPrice ?? cart[i].originalPrice,
            promoType: promoType ?? cart[i].promoType,
            promoLabel: promoLabel ?? cart[i].promoLabel,
            promoName: promoName ?? cart[i].promoName,
          };
        } else {
          cart.push({
            productId,
            name,
            quantity,
            notes,
            price,
            originalPrice,
            promoType,
            promoLabel,
            promoName,
          });
        }
        set({ cart });
      },

      removeFromCart: (productId) =>
        set({ cart: get().cart.filter((l) => l.productId !== productId) }),

      setLineQty: (productId, quantity) => {
        if (quantity < 1) {
          set({ cart: get().cart.filter((l) => l.productId !== productId) });
          return;
        }
        set({ cart: get().cart.map((l) => l.productId === productId ? { ...l, quantity } : l) });
      },

      setLineNotes: (productId, notes) =>
        set({ cart: get().cart.map((l) => l.productId === productId ? { ...l, notes } : l) }),

      clearCart: () => set({ cart: [] }),

      updateLinePrice: (productId, price) => {
        if (price < 0) { console.warn("[updateLinePrice] price negativo"); return; }
        set({ cart: get().cart.map((l) => l.productId === productId ? { ...l, price } : l) });
      },

      syncCartWithCatalog: (products) => {
        const current = get().cart;
        if (!current.length || !products.length) return;
        const byId = new Map(products.map((p) => [p.id, p]));
        let changed = false;

        const updated = current.map((line) => {
          const p = byId.get(line.productId);
          if (!p) return line;
          const nextPrice = p.dynamicPrice ?? p.price;
          const nextOrig = p.multiplierPrice ?? p.price;
          const promo = p.activePromotion;
          const nextPromoType = promo?.type;
          const nextPromoName = promo?.name;
          if (
            line.price !== nextPrice ||
            line.originalPrice !== nextOrig ||
            line.promoType !== nextPromoType ||
            line.promoName !== nextPromoName
          ) {
            changed = true;
            return {
              ...line,
              price: nextPrice,
              originalPrice: nextOrig,
              promoType: nextPromoType,
              promoName: nextPromoName,
              promoLabel: promo
                ? promo.type === "PERCENT"
                  ? `-${promo.value}%`
                  : promo.type === "FLAT"
                    ? `-$${promo.value}`
                    : promo.type === "2X1"
                      ? "2×1"
                      : "Promo"
                : undefined,
            };
          }
          return line;
        });

        if (changed) set({ cart: updated });
      },
    }),
    { name: "bartender-client", skipHydration: true },
  ),
);
