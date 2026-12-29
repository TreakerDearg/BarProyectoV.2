import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { CartLine, AppliedCoupon, ProductPublicDTO } from "../types/api";
import { getProductPricingDisplay } from "../utils/pricing";

interface CartState {
  cart: CartLine[];
  appliedCoupon: AppliedCoupon | null;
  tipPercent: number;
  addToCart: (item: Omit<CartLine, "quantity"> & { quantity?: number }) => void;
  removeFromCart: (productId: string) => void;
  setLineQty: (productId: string, quantity: number) => void;
  setLineNotes: (productId: string, notes: string) => void;
  clearCart: () => void;
  syncCartWithCatalog: (products: ProductPublicDTO[]) => void;
  getTotalItems: () => number;
  getTotalPrice: () => number;
  applyCoupon: (coupon: AppliedCoupon) => void;
  removeCoupon: () => void;
  setTipPercent: (percent: number) => void;
  getGrossSubtotal: () => number;
  getPromoSavings: () => number;
  getSubtotal: () => number;
  getDiscountAmount: () => number;
  getTipAmount: () => number;
  getTotalWithTipAndDiscount: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      cart: [],
      appliedCoupon: null,
      tipPercent: 10,

      addToCart: ({
        productId,
        name,
        price,
        originalPrice,
        promoType,
        promoLabel,
        promoName,
        notes = "",
        image,
        quantity = 1,
      }) => {
        if (!productId || price < 0 || quantity <= 0) return;

        const current = [...get().cart];
        const existingIndex = current.findIndex((item) => item.productId === productId);

        if (existingIndex >= 0) {
          current[existingIndex] = {
            ...current[existingIndex],
            quantity: current[existingIndex].quantity + quantity,
            notes: notes || current[existingIndex].notes,
            price,
            originalPrice: originalPrice ?? current[existingIndex].originalPrice,
            promoType: promoType ?? current[existingIndex].promoType,
            promoLabel: promoLabel ?? current[existingIndex].promoLabel,
            promoName: promoName ?? current[existingIndex].promoName,
          };
          set({ cart: current });
        } else {
          set({
            cart: [
              ...current,
              {
                productId,
                name,
                price,
                originalPrice,
                promoType,
                promoLabel,
                promoName,
                quantity,
                notes,
                image,
              },
            ],
          });
        }
      },

      removeFromCart: (productId) => {
        set({ cart: get().cart.filter((i) => i.productId !== productId) });
      },

      setLineQty: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeFromCart(productId);
          return;
        }
        set({
          cart: get().cart.map((i) => (i.productId === productId ? { ...i, quantity } : i)),
        });
      },

      setLineNotes: (productId, notes) => {
        set({
          cart: get().cart.map((i) => (i.productId === productId ? { ...i, notes } : i)),
        });
      },

      clearCart: () => set({ cart: [] }),

      syncCartWithCatalog: (products) => {
        const current = get().cart;
        if (!current.length || !products.length) return;
        const byId = new Map(products.map((p) => [p.id, p]));
        let changed = false;

        const updated = current.map((line) => {
          const prod = byId.get(line.productId);
          if (!prod) return line;
          const display = getProductPricingDisplay(prod);
          if (
            line.price !== display.currentPrice ||
            line.originalPrice !== display.listPrice ||
            line.promoType !== display.promoType ||
            line.promoLabel !== (display.badgeLabel ?? undefined) ||
            line.promoName !== display.promoName
          ) {
            changed = true;
            return {
              ...line,
              price: display.currentPrice,
              originalPrice: display.listPrice,
              promoType: display.promoType,
              promoLabel: display.badgeLabel ?? undefined,
              promoName: display.promoName,
            };
          }
          return line;
        });

        if (changed) set({ cart: updated });
      },

      getTotalItems: () => get().cart.reduce((sum, item) => sum + item.quantity, 0),

      getGrossSubtotal: () =>
        get().cart.reduce((sum, item) => sum + (item.originalPrice ?? item.price) * item.quantity, 0),

      getPromoSavings: () => {
        const cart = get().cart;
        const unitSavings = cart.reduce(
          (sum, item) => sum + Math.max(0, (item.originalPrice ?? item.price) - item.price) * item.quantity,
          0
        );
        const twoForOneSavings = cart.reduce(
          (sum, item) =>
            item.promoType === "2X1" && item.quantity >= 2
              ? sum + Math.floor(item.quantity / 2) * item.price
              : sum,
          0
        );
        return Math.round((unitSavings + twoForOneSavings) * 100) / 100;
      },

      getSubtotal: () => {
        const cart = get().cart;
        const raw = cart.reduce((s, i) => s + i.price * i.quantity, 0);
        const twoForOneSavings = cart.reduce(
          (sum, item) =>
            item.promoType === "2X1" && item.quantity >= 2
              ? sum + Math.floor(item.quantity / 2) * item.price
              : sum,
          0
        );
        return Math.max(0, raw - twoForOneSavings);
      },

      getTotalPrice: () => get().getSubtotal(),

      applyCoupon: (coupon) => set({ appliedCoupon: coupon }),

      removeCoupon: () => set({ appliedCoupon: null }),

      setTipPercent: (percent) => set({ tipPercent: percent }),

      getDiscountAmount: () => {
        const { appliedCoupon, getSubtotal } = get();
        if (!appliedCoupon) return 0;
        const subtotal = getSubtotal();
        if (appliedCoupon.type === "PERCENT") return Math.round((subtotal * appliedCoupon.value) / 100);
        if (appliedCoupon.type === "FLAT") return Math.min(appliedCoupon.value, subtotal);
        return 0;
      },

      getTipAmount: () => {
        const base = get().getSubtotal() - get().getDiscountAmount();
        return Math.round((base * get().tipPercent) / 100);
      },

      getTotalWithTipAndDiscount: () =>
        get().getSubtotal() - get().getDiscountAmount() + get().getTipAmount(),
    }),
    {
      name: "nebula-cart-storage",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
