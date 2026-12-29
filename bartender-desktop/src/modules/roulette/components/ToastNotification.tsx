import { useEffect, useState } from "react";
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from "lucide-react";

export type ToastType = "success" | "error" | "info" | "warning";

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message: string;
  duration?: number;
}

interface ToastProps {
  toast: Toast;
  onClose: (id: string) => void;
}

const STYLE_MAP: Record<ToastType, { border: string; iconClass: string; Icon: typeof Info }> = {
  success: {
    border: "border-[var(--dash-success-border)]",
    iconClass: "text-[var(--dash-success-text)]",
    Icon: CheckCircle,
  },
  error: {
    border: "border-[var(--dash-danger-border)]",
    iconClass: "text-[var(--dash-danger-text)]",
    Icon: AlertCircle,
  },
  info: {
    border: "border-[var(--dash-accent-border)]",
    iconClass: "text-[var(--dash-accent-text)]",
    Icon: Info,
  },
  warning: {
    border: "border-[var(--dash-gold-border)]",
    iconClass: "text-[var(--dash-gold-text)]",
    Icon: AlertTriangle,
  },
};

function ToastItem({ toast, onClose }: ToastProps) {
  const [isVisible, setIsVisible] = useState(true);
  const { border, iconClass, Icon } = STYLE_MAP[toast.type];

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(() => onClose(toast.id), 250);
    }, toast.duration || 4500);

    return () => clearTimeout(timer);
  }, [toast.id, toast.duration, onClose]);

  return (
    <div
      role="status"
      className={`flex items-start gap-2.5 p-3.5 rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border shadow-[var(--dash-shadow-popover)] transition-all duration-200 ${border} ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2"
      }`}
    >
      <Icon size={16} className={`shrink-0 mt-0.5 ${iconClass}`} aria-hidden="true" />
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-[var(--dash-text)]">{toast.title}</p>
        <p className="text-xs text-[var(--dash-text-muted)] mt-0.5">{toast.message}</p>
      </div>
      <button
        type="button"
        aria-label="Cerrar notificación"
        onClick={() => {
          setIsVisible(false);
          setTimeout(() => onClose(toast.id), 200);
        }}
        className="p-1 rounded-[6px] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-surface-hover)]"
      >
        <X size={13} aria-hidden="true" />
      </button>
    </div>
  );
}

interface ToastContainerProps {
  toasts: Toast[];
  onClose: (id: string) => void;
}

export default function ToastContainer({ toasts, onClose }: ToastContainerProps) {
  if (!toasts.length) return null;

  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto">
          <ToastItem toast={toast} onClose={onClose} />
        </div>
      ))}
    </div>
  );
}
