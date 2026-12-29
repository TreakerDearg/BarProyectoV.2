import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  X,
  CheckCircle,
  AlertTriangle,
  Info,
  XCircle,
  ChevronRight,
  Trash2,
  CheckCheck,
  RefreshCw,
} from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { useConfigStore } from "../../store/configStore";
import { useThemeStore } from "../../store/themeStore";
import { getSocket, connectSalonSockets } from "../../services/socket";
import {
  deleteNotification as apiDeleteNotification,
  getNotifications as apiGetNotifications,
  markAllNotificationsRead as apiMarkAllRead,
  markNotificationRead as apiMarkRead,
  type BackendNotification,
} from "../../services/notificationService";
import { NotificationCenterContext, useNotificationBell } from "./notificationContext";
import type { Notification, NotificationType } from "./notificationTypes";

// eslint-disable-next-line react-refresh/only-export-components
export { useNotificationBell };

function playSubtleChime(type: NotificationType) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = type === "error" ? 440 : type === "warning" ? 520 : 620;
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.2);
  } catch {
    // Ignore audio context block
  }
}

function mapBackendNotification(n: BackendNotification): Notification {
  return {
    id: n._id,
    type: n.type,
    category: n.category,
    title: n.title,
    message: n.message,
    priority: n.priority,
    link: n.link,
    read: n.read,
    timestamp: new Date(n.createdAt),
    persisted: true,
  };
}

export function NotificationCenterProvider({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((s) => s.accessToken);
  const soundEnabled = useConfigStore((s) => s.soundEnabled);
  const fetchConfig = useConfigStore((s) => s.fetchConfig);
  const setConfig = useConfigStore((s) => s.setConfig);

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  const refreshNotifications = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await apiGetNotifications({ limit: 60 });
      setNotifications(res.notifications.map(mapBackendNotification));
      setUnreadCount(res.unreadCount);
    } catch {
      // Fail silently if offline
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    void fetchConfig();
    void refreshNotifications();
    connectSalonSockets(token);

    const socket = getSocket();
    if (!socket) return;

    const onNewNotification = (payload: BackendNotification) => {
      if (!payload?._id) return;
      const mapped = mapBackendNotification(payload);
      setNotifications((prev) => {
        if (prev.some((n) => n.id === mapped.id)) return prev;
        return [mapped, ...prev.slice(0, 79)];
      });
      setUnreadCount((c) => c + 1);
      if (soundEnabled) {
        playSubtleChime(mapped.type);
      }
    };

    const onConfigUpdated = (cfg: unknown) => {
      if (cfg && typeof cfg === "object" && "business" in cfg) {
        setConfig(cfg as Parameters<typeof setConfig>[0]);
      }
    };

    socket.on("notification:new", onNewNotification);
    socket.on("config:updated", onConfigUpdated);

    return () => {
      socket.off("notification:new", onNewNotification);
      socket.off("config:updated", onConfigUpdated);
    };
  }, [token, soundEnabled, fetchConfig, refreshNotifications, setConfig]);

  const addNotification = useCallback(
    (notification: Omit<Notification, "id" | "timestamp">) => {
      const id = crypto.randomUUID();
      const item: Notification = {
        ...notification,
        id,
        read: false,
        timestamp: new Date(),
        persisted: false,
      };
      setNotifications((prev) => [item, ...prev.slice(0, 79)]);
      setUnreadCount((c) => c + 1);
      if (soundEnabled) playSubtleChime(item.type);
    },
    [soundEnabled]
  );

  const removeNotification = useCallback(async (id: string) => {
    let wasUnread = false;
    let isPersisted = false;
    setNotifications((prev) => {
      const found = prev.find((n) => n.id === id);
      if (found) {
        wasUnread = !found.read;
        isPersisted = Boolean(found.persisted);
      }
      return prev.filter((n) => n.id !== id);
    });
    if (wasUnread) setUnreadCount((c) => Math.max(0, c - 1));
    if (isPersisted) {
      await apiDeleteNotification(id).catch(() => {});
    }
  }, []);

  const markAsRead = useCallback(async (id: string) => {
    let isPersisted = false;
    let changed = false;
    setNotifications((prev) =>
      prev.map((n) => {
        if (n.id === id && !n.read) {
          changed = true;
          isPersisted = Boolean(n.persisted);
          return { ...n, read: true };
        }
        return n;
      })
    );
    if (changed) setUnreadCount((c) => Math.max(0, c - 1));
    if (isPersisted) {
      const res = await apiMarkRead(id).catch(() => null);
      if (res) setUnreadCount(res.unreadCount);
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
    await apiMarkAllRead().catch(() => {});
  }, []);

  const clearAll = useCallback(() => {
    setNotifications((prev) => prev.filter((n) => n.persisted));
    void markAllAsRead();
  }, [markAllAsRead]);

  const togglePanel = useCallback(() => setIsPanelOpen((v) => !v), []);
  const closePanel = useCallback(() => setIsPanelOpen(false), []);

  useEffect(() => {
    if (!isPanelOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closePanel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isPanelOpen, closePanel]);

  return (
    <NotificationCenterContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        addNotification,
        removeNotification,
        markAsRead,
        markAllAsRead,
        refreshNotifications,
        clearAll,
        isPanelOpen,
        togglePanel,
        closePanel,
      }}
    >
      {children}
      <NotificationCenterPanel
        notifications={notifications}
        unreadCount={unreadCount}
        loading={loading}
        isOpen={isPanelOpen}
        onClose={closePanel}
        onRemove={removeNotification}
        onMarkRead={markAsRead}
        onMarkAllRead={markAllAsRead}
        onRefresh={refreshNotifications}
      />
    </NotificationCenterContext.Provider>
  );
}

export function NotificationBell({
  onToggle,
  unreadCount,
}: {
  isOpen: boolean;
  onToggle: () => void;
  unreadCount: number;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={`Notificaciones ${unreadCount > 0 ? `(${unreadCount} sin leer)` : ""}`}
      className="relative p-2 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-elevated)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] transition-colors"
    >
      <Bell size={18} aria-hidden="true" />
      {unreadCount > 0 && (
        <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-[var(--dash-danger)] rounded-full flex items-center justify-center text-[10px] font-bold text-white tabular-nums">
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      )}
    </button>
  );
}

type PanelFilter = "all" | "unread" | "critical";

interface NotificationCenterPanelProps {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  isOpen: boolean;
  onClose: () => void;
  onRemove: (id: string) => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onRefresh: () => void;
}

function NotificationCenterPanel({
  notifications,
  unreadCount,
  loading,
  isOpen,
  onClose,
  onRemove,
  onMarkRead,
  onMarkAllRead,
  onRefresh,
}: NotificationCenterPanelProps) {
  const theme = useThemeStore((s) => s.theme);
  const [filter, setFilter] = useState<PanelFilter>("all");

  const filtered = useMemo(() => {
    if (filter === "unread") return notifications.filter((n) => !n.read);
    if (filter === "critical") {
      return notifications.filter(
        (n) => n.type === "error" || n.priority === "high" || n.priority === "critical"
      );
    }
    return notifications;
  }, [notifications, filter]);

  const [nowTs, setNowTs] = useState(() => Date.now());

  useEffect(() => {
    if (!isOpen) return;
    const id = setInterval(() => setNowTs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, [isOpen]);

  if (!isOpen) return null;

  const getIcon = (type: NotificationType) => {
    switch (type) {
      case "success":
        return <CheckCircle size={16} className="text-[var(--dash-success-text)]" aria-hidden="true" />;
      case "error":
        return <XCircle size={16} className="text-[var(--dash-danger-text)]" aria-hidden="true" />;
      case "warning":
        return <AlertTriangle size={16} className="text-[var(--dash-warning-text)]" aria-hidden="true" />;
      default:
        return <Info size={16} className="text-[var(--dash-accent-text)]" aria-hidden="true" />;
    }
  };

  const formatTime = (date: Date) => {
    const diff = Math.max(0, nowTs - date.getTime());
    const min = Math.floor(diff / 60000);
    const hrs = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (min < 1) return "Ahora";
    if (min < 60) return `Hace ${min} min`;
    if (hrs < 24) return `Hace ${hrs} h`;
    return `Hace ${days} d`;
  };

  return (
    <div className="dash-shell" data-theme={theme}>
      <div
        className="fixed inset-0 bg-black/60 z-[110]"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Centro de notificaciones"
        className="fixed top-0 right-0 h-full w-full max-w-md bg-[var(--dash-surface)] border-l border-[var(--dash-border-strong)] z-[111] shadow-[var(--dash-shadow-popover)] flex flex-col"
      >
        <div className="p-4 sm:p-5 border-b border-[var(--dash-border)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[var(--dash-text)]">Notificaciones</h2>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)] tabular-nums">
                  {unreadCount} sin leer
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onRefresh}
                aria-label="Actualizar notificaciones"
                className="w-8 h-8 inline-flex items-center justify-center rounded-[6px] border border-[var(--dash-border)] bg-[var(--dash-surface-elevated)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
              >
                <RefreshCw size={14} className={loading ? "animate-spin" : ""} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar notificaciones"
                className="w-8 h-8 inline-flex items-center justify-center rounded-[6px] border border-[var(--dash-border)] bg-[var(--dash-surface-elevated)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="inline-flex p-0.5 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]">
              {(
                [
                  { id: "all", label: "Todas" },
                  { id: "unread", label: "No leídas" },
                  { id: "critical", label: "Críticas" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-[6px] text-xs font-medium ${
                    filter === tab.id
                      ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                      : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--dash-gold-text)] hover:underline"
              >
                <CheckCheck size={13} aria-hidden="true" />
                Marcar leídas
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-2 dash-scrollbar">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-12 px-4">
              <Bell size={36} className="text-[var(--dash-text-muted)] opacity-35 mb-3" aria-hidden="true" />
              <p className="text-sm font-medium text-[var(--dash-text)]">
                {filter === "all" ? "No hay notificaciones" : "Sin elementos en este filtro"}
              </p>
              <p className="text-xs text-[var(--dash-text-muted)] mt-1">
                Los avisos de stock bajo, alertas y premios legendarios aparecerán aquí.
              </p>
            </div>
          ) : (
            filtered.map((n) => (
              <article
                key={n.id}
                className={`rounded-[var(--dash-radius-control)] border p-3 transition-colors ${
                  n.read
                    ? "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] opacity-80"
                    : "border-[var(--dash-gold-border)] bg-[var(--dash-surface-elevated)]"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div className="shrink-0 mt-0.5">{getIcon(n.type)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[var(--dash-text)] leading-snug">
                        {n.title}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onRemove(n.id)}
                        aria-label={`Eliminar notificación ${n.title}`}
                        className="p-0.5 rounded text-[var(--dash-text-muted)] hover:text-[var(--dash-danger-text)] shrink-0"
                      >
                        <Trash2 size={12} aria-hidden="true" />
                      </button>
                    </div>
                    <p className="text-xs text-[var(--dash-text-secondary)] mt-0.5 leading-snug">
                      {n.message}
                    </p>
                    <div className="flex items-center justify-between gap-2 mt-2 text-[11px]">
                      <span className="text-[var(--dash-text-muted)] tabular-nums">
                        {formatTime(n.timestamp)}
                      </span>
                      <div className="flex items-center gap-2">
                        {!n.read && (
                          <button
                            type="button"
                            onClick={() => onMarkRead(n.id)}
                            className="text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                          >
                            Marcar leída
                          </button>
                        )}
                        {n.link && (
                          <button
                            type="button"
                            onClick={() => {
                              void onMarkRead(n.id);
                              onClose();
                              window.location.hash = "";
                              window.history.pushState({}, "", n.link);
                              window.dispatchEvent(new PopStateEvent("popstate"));
                            }}
                            className="inline-flex items-center gap-0.5 font-medium text-[var(--dash-gold-text)] hover:underline"
                          >
                            Abrir
                            <ChevronRight size={12} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
