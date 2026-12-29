export type DiscountType = "PERCENT" | "FLAT";

export type DiscountReason =
  | "WAIT_TIME"
  | "QUALITY_ISSUE"
  | "COMP"
  | "EMPLOYEE"
  | "OTHER";

export type DiscountStatus = "PENDING" | "APPLIED" | "REJECTED" | "EXPIRED";

export interface AppliedOrderDiscount {
  _id?: string;
  type: DiscountType | "2X1" | "CUSTOM";
  value: number;
  amount: number;
  reason: DiscountReason | string;
  note?: string;
  promotionId?: string | null;
  promotionName?: string;
  items?: string[];
  appliedAt?: string | null;
}

export interface OrderItem {
  _id: string;
  product?: string | { _id: string; name?: string; type?: string; price?: number };
  productId?: string;
  name: string;
  price: number;
  originalPrice?: number;
  quantity: number;
  type?: "drink" | "food" | "menu";
  status?: "pending" | "preparing" | "ready" | "served" | "cancelled";
}

export interface Order {
  _id: string;
  id?: string;
  table: string | { _id?: string; number?: number | string; location?: string };
  tableLabel?: string;
  total: number;
  subtotal?: number;
  discountTotal?: number;
  discounts?: AppliedOrderDiscount[];
  sessionStatus?: "open" | "closed";
  status?: "pending" | "in-progress" | "completed" | "cancelled";
  createdAt?: string;
  items: OrderItem[];
}

export interface SelectedItem extends OrderItem {
  selected: boolean;
}

export interface DiscountStatsData {
  todayTotal: number;
  averagePercent: number;
  appliedCount: number;
  averageDiscount?: number;
}

export interface DailyLimitInfo {
  role: string;
  maxAmount: number;
  maxCount: number;
  usedAmount: number;
  usedCount: number;
  remainingAmount: number;
  remainingCount: number;
}

export interface PendingDiscountRecord {
  _id: string;
  order: string | { _id?: string; table?: unknown; total?: number };
  type: DiscountType;
  value: number;
  amountApplied: number;
  reason: DiscountReason;
  note?: string;
  status: DiscountStatus;
  approvalStage: "NONE" | "LEVEL_1" | "LEVEL_2" | "LEVEL_3" | "FINAL";
  approvalRequestedAt?: string;
  appliedBy?: { _id?: string; name?: string; role?: string };
}
