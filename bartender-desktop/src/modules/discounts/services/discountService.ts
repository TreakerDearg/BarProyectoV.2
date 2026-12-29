import api from "../../../services/api";
import { applyDiscount as applyOrderDiscount, getOrders } from "../../orders/services/orderService";
import type {
  DailyLimitInfo,
  DiscountReason,
  DiscountStatsData,
  DiscountType,
  Order,
  PendingDiscountRecord,
} from "../types/discounts";

export interface ApplyDiscountDTO {
  orderId: string;
  items: string[];
  type: DiscountType;
  value: number;
  reason: DiscountReason;
  note?: string;
  promotionId?: string;
}

const extractError = (error: unknown): string => {
  const err = error as {
    response?: { data?: { message?: string; error?: string } };
    message?: string;
  };
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    "Error inesperado en descuentos"
  );
};

export const discountService = {
  async applyDiscount(data: ApplyDiscountDTO) {
    try {
      return await applyOrderDiscount(data);
    } catch (error) {
      throw new Error(extractError(error));
    }
  },

  async removeOrderDiscount(orderId: string, discountId: string) {
    try {
      const res = await api.delete(`/orders/${orderId}/discount/${discountId}`);
      return res?.data ?? res;
    } catch (error) {
      throw new Error(extractError(error));
    }
  },

  async getActiveOrders(signal?: AbortSignal): Promise<Order[]> {
    const orders = await getOrders({ sessionStatus: "open", signal });
    return (orders || [])
      .filter((order) => Array.isArray(order.items) && order.items.length > 0)
      .map((order) => {
        const rawTable = order.table as Order["table"];
        const tableLabel =
          typeof rawTable === "object" && rawTable?.number != null
            ? `Mesa ${String(rawTable.number).padStart(2, "0")}`
            : typeof rawTable === "string" && /^\d+$/.test(rawTable)
              ? `Mesa ${rawTable.padStart(2, "0")}`
              : "Barra";

        return {
          ...order,
          _id: order._id || order.id || "",
          table: rawTable,
          tableLabel,
        } as Order;
      });
  },

  async getTodayStats(signal?: AbortSignal): Promise<DiscountStatsData> {
    try {
      const res = await api.get("/discounts/stats/daily", { signal });
      const data = res?.data ?? res;
      return {
        todayTotal: Number(data?.summary?.totalAmount || 0),
        averagePercent: Number(data?.byType?.PERCENT?.averageValue || 0),
        appliedCount: Number(data?.summary?.totalDiscounts || 0),
        averageDiscount: Number(data?.summary?.averageDiscount || 0),
      };
    } catch (error) {
      throw new Error(extractError(error));
    }
  },

  async getDailyLimitRemaining(signal?: AbortSignal): Promise<DailyLimitInfo> {
    try {
      const res = await api.get("/discounts/limits/remaining", { signal });
      const data = res?.data ?? res;
      return {
        role: String(data?.role || "staff"),
        maxAmount: Number(data?.limits?.maxAmount || 0),
        maxCount: Number(data?.limits?.maxCount || 0),
        usedAmount: Number(data?.used?.amount || 0),
        usedCount: Number(data?.used?.count || 0),
        remainingAmount: Number(data?.remaining?.amount || 0),
        remainingCount: Number(data?.remaining?.count || 0),
      };
    } catch (error) {
      throw new Error(extractError(error));
    }
  },

  async getPendingApprovals(signal?: AbortSignal): Promise<PendingDiscountRecord[]> {
    try {
      const res = await api.get("/discounts/pending", { signal });
      const data = res?.data ?? res;
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  },

  async approvePending(discount: PendingDiscountRecord) {
    try {
      const endpoint =
        discount.approvalStage === "LEVEL_1"
          ? `/discounts/${discount._id}/approve-level-1`
          : discount.approvalStage === "LEVEL_2"
            ? `/discounts/${discount._id}/approve-level-2`
            : discount.approvalStage === "LEVEL_3"
              ? `/discounts/${discount._id}/approve-level-3`
              : `/discounts/${discount._id}/approve`;
      const res = await api.patch(endpoint);
      return res?.data ?? res;
    } catch (error) {
      throw new Error(extractError(error));
    }
  },

  async rejectPending(discountId: string) {
    try {
      const res = await api.patch(`/discounts/${discountId}/reject`);
      return res?.data ?? res;
    } catch (error) {
      throw new Error(extractError(error));
    }
  },
};
