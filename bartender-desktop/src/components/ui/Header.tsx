import { useEffect, useRef, useState, type RefObject } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Menu,
  Wifi,
  WifiOff,
  ChevronDown,
  Settings,
  LogOut,
  Sun,
  Moon,
} from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { useUIStore } from "../../store/uiStore";
import { useThemeStore } from "../../store/themeStore";
import { useDashboardStore } from "../../modules/dashboard/store/dashboardStore";
import { routesConfig } from "../../routes/routes.config";
import { canAccessPath } from "../../config/accessControl";
import { socketService } from "../../services/socket";

interface HeaderProps {
  menuTriggerRef?: RefObject<HTMLButtonElement | null>;
  showThemeToggle?: boolean;
}

const ROLE_LABELS: Record<string, string> = {
  admin: "Administrador",
  manager: "Encargado",
  bartender: "Bartender",
  waiter: "Mozo",
  cashier: "Caja",
  kitchen: "Cocina",
};

export default function Header({ menuTriggerRef, showThemeToggle = false }: HeaderProps) {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const mobileMenuOpen = useUIStore((state) => state.mobileMenuOpen);
  const toggleMobileMenu = useUIStore((state) => state.toggleMobileMenu);
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);
  const socketConnectedStore = useDashboardStore((state) => state.socketConnected);
  const isOnline = socketConnectedStore || socketService.isConnected();

  const location = useLocation();
  const navigate = useNavigate();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!userMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setUserMenuOpen(false);
    };
    const onPointerDown = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onPointerDown);
    };
  }, [userMenuOpen]);

  const currentRoute = [...routesConfig]
    .sort((a, b) => b.path.length - a.path.length)
    .find((route) => location.pathname.startsWith(route.path));

  const tabs = (currentRoute?.children ?? []).filter((tab) =>
    canAccessPath(user?.role, tab.path)
  );

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((w: string) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "?";

  const canAccessSettings = canAccessPath(user?.role, "/settings");

  return (
    <div className="flex flex-col bg-[var(--dash-surface)] border-b border-[var(--dash-border)]">
      <div className="flex items-center justify-between px-4 sm:px-6 h-14 gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            ref={menuTriggerRef}
            type="button"
            onClick={toggleMobileMenu}
            aria-label="Abrir menú de navegación"
            aria-expanded={mobileMenuOpen}
            className="lg:hidden min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-lg text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-surface-hover)] transition-colors"
          >
            <Menu size={20} aria-hidden="true" />
          </button>

          <h1 className="text-lg font-bold text-[var(--dash-text)] truncate">
            {currentRoute?.title ?? "Dashboard"}
          </h1>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 flex-shrink-0">
          {showThemeToggle && (
            <div
              className="flex items-center gap-0.5 p-1 rounded-lg bg-[var(--dash-surface-subtle)] border border-[var(--dash-border)]"
              role="group"
              aria-label="Modo de iluminación"
            >
              <button
                type="button"
                onClick={() => setTheme("light")}
                aria-pressed={theme === "light"}
                title="Modo Día (Recepción y salón)"
                className={`inline-flex items-center gap-1.5 min-h-[32px] px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                  theme === "light"
                    ? "bg-[var(--dash-surface)] text-[var(--dash-accent)] border border-[var(--dash-border-strong)] shadow-sm"
                    : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
                }`}
              >
                <Sun size={13} aria-hidden="true" />
                <span className="hidden md:inline">Día</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme("dark")}
                aria-pressed={theme === "dark"}
                title="Modo Noche (Barra y cocina)"
                className={`inline-flex items-center gap-1.5 min-h-[32px] px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                  theme === "dark"
                    ? "bg-[var(--dash-surface-elevated)] text-[var(--dash-accent)] border border-[var(--dash-border-strong)]"
                    : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
                }`}
              >
                <Moon size={13} aria-hidden="true" />
                <span className="hidden md:inline">Noche</span>
              </button>
            </div>
          )}

          <div
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${
              isOnline
                ? "bg-[var(--dash-success-tint)] border-[var(--dash-success-border)] text-[var(--dash-success-text)]"
                : "bg-[var(--dash-danger-tint)] border-[var(--dash-danger-border)] text-[var(--dash-danger-text)]"
            }`}
            title={isOnline ? "Conexión en tiempo real activa" : "Sin conexión en tiempo real"}
          >
            {isOnline ? <Wifi size={13} aria-hidden="true" /> : <WifiOff size={13} aria-hidden="true" />}
            <span className="hidden sm:inline">{isOnline ? "En vivo" : "Sin conexión"}</span>
          </div>

          <div className="relative" ref={menuContainerRef}>
            <button
              type="button"
              onClick={() => setUserMenuOpen((v) => !v)}
              aria-expanded={userMenuOpen}
              aria-haspopup="menu"
              className="flex items-center gap-2 min-h-[40px] px-2.5 py-1 rounded-lg bg-[var(--dash-surface-elevated)] border border-[var(--dash-border)] hover:border-[var(--dash-border-strong)] transition-colors"
            >
              <span className="w-7 h-7 rounded-md bg-[var(--dash-accent-tint)] border border-[var(--dash-accent-border)] flex items-center justify-center text-xs font-bold text-[var(--dash-accent)] flex-shrink-0">
                {initials}
              </span>
              <span className="hidden sm:flex flex-col items-start leading-tight">
                <span className="text-sm font-semibold text-[var(--dash-text)]">
                  {user?.name?.split(" ")[0] ?? "Usuario"}
                </span>
                <span className="text-[11px] text-[var(--dash-text-muted)]">
                  {ROLE_LABELS[user?.role ?? ""] ?? user?.role ?? "Personal"}
                </span>
              </span>
              <ChevronDown
                size={14}
                className={`text-[var(--dash-text-muted)] transition-transform duration-150 ${
                  userMenuOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {userMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-1.5 w-52 rounded-[10px] bg-[var(--dash-surface)] border border-[var(--dash-border-strong)] py-1.5 z-50"
                style={{ boxShadow: "var(--dash-shadow-popover)" }}
              >
                <div className="px-3.5 py-2 border-b border-[var(--dash-border)]">
                  <p className="text-sm font-semibold text-[var(--dash-text)] truncate">
                    {user?.name ?? "Usuario"}
                  </p>
                  <p className="text-xs text-[var(--dash-text-muted)] truncate">
                    {ROLE_LABELS[user?.role ?? ""] ?? user?.role ?? "Personal"}
                  </p>
                </div>

                {canAccessSettings && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setUserMenuOpen(false);
                      navigate("/settings");
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-surface-hover)] transition-colors"
                  >
                    <Settings size={15} aria-hidden="true" />
                    <span>Configuración</span>
                  </button>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setUserMenuOpen(false);
                    logout();
                    navigate("/", { replace: true });
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-[var(--dash-danger-text)] hover:bg-[var(--dash-danger-tint)] transition-colors"
                >
                  <LogOut size={15} aria-hidden="true" />
                  <span>Cerrar sesión</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {tabs.length > 0 && (
        <div className="flex items-center gap-1 px-4 sm:px-6 border-t border-[var(--dash-border)] overflow-x-auto">
          {tabs.map((tab) => (
            <NavLink
              key={tab.path}
              to={tab.path}
              className={({ isActive }) =>
                `relative px-3.5 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors ${
                  isActive
                    ? "text-[var(--dash-accent)] border-b-2 border-[var(--dash-accent)]"
                    : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border-b-2 border-transparent"
                }`
              }
            >
              {tab.name}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  );
}
