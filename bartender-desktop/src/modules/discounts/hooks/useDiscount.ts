import { useMemo, useState, useCallback } from "react";
import type {
  DiscountReason,
  DiscountType,
  SelectedItem,
} from "../types/discounts";

export type DiscountScope = "order" | "items";

interface UseDiscountProps {
  items: SelectedItem[];
  orderSubtotal?: number;
  orderCurrentTotal?: number;
}

export function useDiscount({
  items,
  orderSubtotal = 0,
  orderCurrentTotal,
}: UseDiscountProps) {
  const [scope, setScope] = useState<DiscountScope>("order");
  const [type, setType] = useState<DiscountType>("PERCENT");
  const [valueInput, setValueInput] = useState<string>("0");
  const [reason, setReason] = useState<DiscountReason>("WAIT_TIME");
  const [note, setNote] = useState("");
  const value = Number(valueInput || 0);

  const selectedItems = useMemo(() => items.filter((i) => i.selected), [items]);

  const subtotal = useMemo(() => {
    if (scope === "order") {
      if (orderCurrentTotal !== undefined) return Math.max(0, orderCurrentTotal);
      if (orderSubtotal > 0) return orderSubtotal;
      return items.reduce((acc, item) => acc + item.price * item.quantity, 0);
    }
    return selectedItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  }, [scope, orderCurrentTotal, orderSubtotal, items, selectedItems]);

  const discountAmount = useMemo(() => {
    if (subtotal <= 0 || value <= 0 || !Number.isFinite(value)) return 0;
    if (type === "PERCENT") {
      return Math.round(subtotal * (value / 100) * 100) / 100;
    }
    return Math.round(value * 100) / 100;
  }, [type, value, subtotal]);

  const finalTotal = useMemo(
    () => Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100),
    [subtotal, discountAmount]
  );

  const errors = useMemo(() => {
    const errs: string[] = [];
    if (scope === "items" && selectedItems.length === 0) {
      errs.push("Selecciona al menos un producto para aplicar el descuento");
    }
    if (subtotal <= 0) {
      errs.push("No hay saldo disponible para descontar");
    }
    if (value <= 0 || Number.isNaN(value) || !Number.isFinite(value)) {
      errs.push("Ingresa un monto o porcentaje mayor a 0");
    }
    if (type === "PERCENT" && value > 100) {
      errs.push("El porcentaje no puede superar el 100%");
    }
    if (discountAmount > subtotal && subtotal > 0) {
      errs.push("El descuento no puede superar el importe disponible");
    }
    return errs;
  }, [scope, selectedItems.length, subtotal, value, type, discountAmount]);

  const isValid = errors.length === 0;

  const appendNumber = useCallback((num: string) => {
    setValueInput((prev) => {
      if (num === "." && prev.includes(".")) return prev;
      if (prev === "0" && num !== ".") return num;
      if (prev.length >= 7) return prev;
      return `${prev}${num}`;
    });
  }, []);

  const removeLast = useCallback(() => {
    setValueInput((prev) => {
      const next = prev.slice(0, -1);
      return next.length > 0 ? next : "0";
    });
  }, []);

  const reset = useCallback(() => {
    setScope("order");
    setValueInput("0");
    setNote("");
    setType("PERCENT");
    setReason("WAIT_TIME");
  }, []);

  const buildPayload = useCallback(
    (orderId: string) => ({
      orderId,
      items: scope === "items" ? selectedItems.map((i) => i._id) : [],
      type,
      value,
      reason,
      note: note.trim(),
    }),
    [scope, selectedItems, type, value, reason, note]
  );

  return {
    scope,
    type,
    value,
    valueInput,
    reason,
    note,
    setScope,
    setType,
    setValue: setValueInput,
    setReason,
    setNote,
    subtotal,
    discountAmount,
    finalTotal,
    errors,
    isValid,
    appendNumber,
    removeLast,
    reset,
    buildPayload,
  };
}
