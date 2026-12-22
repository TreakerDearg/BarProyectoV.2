import { useEffect, useRef, useState, type RefObject } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { Menu, Wifi, WifiOff, ChevronDown, Settings, LogOut } from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { useUIStore } from "../../store/uiStore";
import { useDashboardStore } from "../../modules/dashboard/store/dashboardStore";
import { routesConfig } from "../../routes/routes.config";
import { canAccessPath } from "../../config/accessControl";
import { socketService } from "../../services/socket";

interface HeaderProps {
  menuTriggerRef?: RefObject<HTMLButtonElement | null>;
}

const ROLE_LABELS: Record<string, string> = {
  admin: "Administrador",
  manager: "Encargado",
  bartender: "Bartender",
  waiter: "Mozo",
  cashier: "Caja",
  kitchen: "Cocina",
};

export default function Header({ menuTriggerRef }: HeaderProps) {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const mobileMenuOpen = useUIStore((state) => state.mobileMenuOpen);
  const toggleMobileMenu = useUIStore((state) => state.toggleMobileMenu);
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
    <div className="flex flex-col bg-[#191715] border-b border-[#2E2A26]">
      <div className="flex items-center justify-between px-4 sm:px-6 h-14 gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            ref={menuTriggerRef}
            type="button"
            onClick={toggleMobileMenu}
            aria-label="Abrir menú de navegación"
            aria-expanded={mobileMenuOpen}
            className="lg:hidden min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-lg text-[#B8B0A6] hover:text-[#F4EFEA] hover:bg-[#221F1C] transition-colors"
          >
            <Menu size={20} aria-hidden="true" />
          </button>

          <h1 className="text-lg font-bold text-[#F4EFEA] truncate">
            {currentRoute?.title ?? "Dashboard"}
          </h1>
        </div>

        <div className="flex items-center gap-2.5 flex-shrink-0">
          <div
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${
              isOnline
                ? "bg-[#4A9D6B]/12 border-[#4A9D6B]/30 text-[#6BC08D]"
                : "bg-[#D9534F]/12 border-[#D9534F]/30 text-[#EA7A77]"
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
              className="flex items-center gap-2.5 min-h-[40px] px-2.5 py-1 rounded-lg bg-[#221F1C] border border-[#2E2A26] hover:border-[#3F3A34] transition-colors"
            >
              <span className="w-7 h-7 rounded-md bg-[#D98A2B]/18 border border-[#D98A2B]/35 flex items-center justify-center text-xs font-bold text-[#E59D42] flex-shrink-0">
                {initials}
              </span>
              <span className="hidden sm:flex flex-col items-start leading-tight">
                <span className="text-sm font-semibold text-[#F4EFEA]">
                  {user?.name?.split(" ")[0] ?? "Usuario"}
                </span>
                <span className="text-[11px] text-[#91887E]">
                  {ROLE_LABELS[user?.role ?? ""] ?? user?.role ?? "Personal"}
                </span>
              </span>
              <ChevronDown
                size={14}
                className={`text-[#91887E] transition-transform duration-150 ${userMenuOpen ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </button>

            {userMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-1.5 w-52 rounded-[10px] bg-[#221F1C] border border-[#3F3A34] shadow-xl py-1.5 z-50"
              >
                <div className="px-3.5 py-2 border-b border-[#2E2A26]">
                  <p className="text-sm font-semibold text-[#F4EFEA] truncate">
                    {user?.name ?? "Usuario"}
                  </p>
                  <p className="text-xs text-[#91887E] truncate">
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
                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-[#B8B0A6] hover:text-[#F4EFEA] hover:bg-[#191715] transition-colors"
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
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-[#EA7A77] hover:bg-[#D9534F]/12 transition-colors"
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
        <div className="flex items-center gap-1 px-4 sm:px-6 border-t border-[#2E2A26] overflow-x-auto">
          {tabs.map((tab) => (
            <NavLink
              key={tab.path}
              to={tab.path}
              className={({ isActive }) =>
                `relative px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? "text-[#E59D42] border-b-2 border-[#D98A2B]"
                    : "text-[#91887E] hover:text-[#F4EFEA] border-b-2 border-transparent"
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
