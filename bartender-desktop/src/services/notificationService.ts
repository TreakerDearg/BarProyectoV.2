import api from "./api";

export type NotificationCategory =
  | "order"
  | "inventory"
  | "reservation"
  | "discount"
  | "roulette"
  | "alert"
  | "staff"
  | "system";

export interface BackendNotification {
  _id: string;
  type: "info" | "success" | "warning" | "error";
  category: NotificationCategory;
  title: string;
  message: string;
  priority: "low" | "medium" | "high" | "critical";
  link?: string;
  read: boolean;
  meta?: Record<string, unknown>;
  createdAt: string;
}

const unwrap = <T,>(res: unknown): T => {
  const rec = res as { data?: T } | null | undefined;
  return (rec?.data ?? res) as T;
};

export async function getNotifications(params?: {
  unreadOnly?: boolean;
  category?: string;
  limit?: number;
}): Promise<{ notifications: BackendNotification[]; unreadCount: number }> {
  const qs = new URLSearchParams();
  if (params?.unreadOnly) qs.set("unreadOnly", "true");
  if (params?.category && params.category !== "all") qs.set("category", params.category);
  if (params?.limit) qs.set("limit", String(params.limit));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  const res = await api.get(`/notifications${suffix}`);
  const data = unwrap<{ notifications?: BackendNotification[]; unreadCount?: number }>(res);
  return {
    notifications: Array.isArray(data?.notifications) ? data.notifications : [],
    unreadCount: Number(data?.unreadCount ?? 0),
  };
}

export async function markNotificationRead(id: string): Promise<{ unreadCount: number }> {
  const res = await api.patch(`/notifications/${id}/read`);
  const data = unwrap<{ unreadCount?: number }>(res);
  return { unreadCount: Number(data?.unreadCount ?? 0) };
}

export async function markAllNotificationsRead(): Promise<void> {
  await api.post("/notifications/read-all");
}

export async function deleteNotification(id: string): Promise<void> {
  await api.delete(`/notifications/${id}`);
}

export async function sendTestNotification(): Promise<{ notification?: BackendNotification }> {
  const res = await api.post("/notifications/test");
  return unwrap<{ notification?: BackendNotification }>(res);
}
