import { createContext, useContext } from "react";
import type { Notification } from "./notificationTypes";

export interface NotificationCenterContextType {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  addNotification: (notification: Omit<Notification, "id" | "timestamp">) => void;
  removeNotification: (id: string) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  refreshNotifications: () => Promise<void>;
  clearAll: () => void;
  isPanelOpen: boolean;
  togglePanel: () => void;
  closePanel: () => void;
}

export const NotificationCenterContext = createContext<NotificationCenterContextType | null>(null);

export function useNotifications(): NotificationCenterContextType {
  const context = useContext(NotificationCenterContext);
  if (!context) {
    throw new Error("useNotifications must be used within a NotificationCenterProvider");
  }
  return context;
}

export function useNotificationBell() {
  const { unreadCount, isPanelOpen, togglePanel, closePanel } = useNotifications();
  return {
    isOpen: isPanelOpen,
    toggle: togglePanel,
    close: closePanel,
    unreadCount,
  };
}
