export type NotificationType = "success" | "error" | "warning" | "info";

export interface Notification {
  id: string;
  type: NotificationType;
  category?: string;
  title: string;
  message: string;
  priority?: "low" | "medium" | "high" | "critical";
  link?: string;
  read?: boolean;
  timestamp: Date;
  duration?: number;
  persisted?: boolean;
  action?: {
    label: string;
    onClick: () => void;
  };
}
