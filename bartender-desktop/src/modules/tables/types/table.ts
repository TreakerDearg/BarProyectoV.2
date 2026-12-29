export type TableStatus =
  | "available"
  | "reserved"
  | "occupied"
  | "maintenance";

export type TableLocation = "indoor" | "outdoor" | "bar";

export interface TableTag {
  label: string;
  type: "allergy" | "diet" | "preference" | "warning" | "other";
  priority: "low" | "medium" | "high";
}

export interface TableOrderDiscount {
  _id?: string;
  type: "PERCENT" | "FLAT" | "2X1" | "CUSTOM";
  value: number;
  amount: number;
  reason: string;
  note?: string;
  promotionName?: string;
}

export interface TableOrder {
  _id: string;
  subtotal?: number;
  total: number;
  status: string;
  sessionStatus: "open" | "closed";
  sessionId?: string;
  paymentStatus?: "unpaid" | "partial" | "paid" | "refunded";
  discountTotal?: number;
  discountAmount?: number;
  discountType?: string;
  discountReason?: string;
  promotionName?: string;
  originalTotal?: number;
  discounts?: TableOrderDiscount[];
}

export interface TableReservationRef {
  _id: string;
  customerName?: string;
  customerPhone?: string;
  guests?: number;
  startTime?: string;
  endTime?: string;
  isVIP?: boolean;
  source?: string;
  notes?: string;
  status?: string;
}

export interface Table {
  _id: string;
  number: number;
  capacity: number;
  status: TableStatus;
  location: TableLocation;

  x: number;
  y: number;
  width: number;
  height: number;
  shape: "rect" | "circle" | "square";

  orders: TableOrder[];

  openedAt?: string | null;
  closedAt?: string | null;
  lastSessionClosedAt?: string | null;

  currentSessionId?: string | null;
  currentReservation?: TableReservationRef | string | null;
  reservationStart?: string | null;
  reservationEnd?: string | null;

  notes?: string;
  tags: TableTag[];

  createdAt?: string;
  updatedAt?: string;

  activeTime?: number;

  totalPayments?: number;
  totalPaid?: number;
  balanceDue?: number;
  lastPaymentAt?: string | null;

  totalAmount?: number;
  totalItems?: number;
  itemCounts?: Record<string, number>;
  activeOrderCount?: number;
  pendingOrdersCount?: number;
  readyItemsCount?: number;

  maintenanceUntil?: string | null;
  tableCode?: string | null;
}

export interface TableReceiptItem {
  name: string;
  quantity: number;
  price: number;
  subtotal: number;
}

export interface TableReceipt {
  receiptNumber: string;
  issuedAt: string;
  table: {
    number: number;
    location: string;
  };
  items: TableReceiptItem[];
  subtotal: number;
  discountTotal: number;
  total: number;
  method: "cash" | "transfer" | "card" | "split";
  change: number;
  processedBy: {
    name: string;
    role: string;
  };
  maintenanceUntil?: string;
  discounts?: Array<{
    type: string;
    value: number;
    amountApplied: number;
    reason: string;
  }>;
}

export interface TableHistoryPayment {
  _id: string;
  amount: number;
  method: "cash" | "transfer" | "card" | "split" | "partial";
  status: string;
  createdAt: string;
  processedBy: {
    name: string;
    role: string;
  };
  receipt?: {
    receiptNumber: string;
  };
}
