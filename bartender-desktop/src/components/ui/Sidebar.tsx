import { useState } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  UtensilsCrossed,
  ClipboardList,
  CalendarDays,
  Armchair,
  Package,
  Wine,
  LogOut,
  BookOpen,
  Users,
  Dices,
  Percent,
  ChevronLeft,
  Settings,
  ChevronDown,
  BarChart3,
  Shield,
  Clock,
  Bell,
  ChefHat,
  Globe,
  Gift,
  X,
} from "lucide-react";

import { useAuthStore } from "../../store/authStore";
import { useUIStore } from "../../store/uiStore";
import { canAccessPath } from "../../config/accessControl";
import { useNotificationBell } from "../shared/NotificationCenter";

const PATHS = {
  DASHBOARD: "/dashboard",
  ORDERS: "/orders",
  TABLES: "/tables",
  RESERVATIONS: "/reservations",
  DISCOUNTS: "/discounts",
  PRODUCTS: "/products",
  MENUS: "/menus",
  INVENTORY: "/inventory",
  RECIPES: "/recipes",
  EMPLOYEES: "/employees",
  EMPLOYEES_DASHBOARD: "/employees/dashboard",
  EMPLOYEES_ROLES: "/employees/roles",
  EMPLOYEES_SHIFTS: "/employees/shifts",
  ROULETTE: "/roulette",
  REWARDS: "/rewards",
  WEB: "/web",
  SETTINGS: "/settings",
};

interface NavItem {
  name: string;
  path: string;
  icon: React.ElementType;
  submenu?: NavItem[];
}

interface NavSection {
  title: string;
  items: NavItem[];
}

interface SidebarProps {
  isMobileDrawer?: boolean;
  onCloseDrawer?: () => void;
}

function NavItemLink({
  item,
  collapsed,
  onNavigate,
}: {
  item: NavItem;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  return (
    <NavLink
      to={item.path}
      end={item.path === "/recipes"}
      onClick={onNavigate}
      title={collapsed ? item.name : undefined}
      aria-label={collapsed ? item.name : undefined}
      className={({ isActive }) =>
        `group flex items-center gap-3 min-h-[42px] px-3 py-2 rounded-[8px] text-sm transition-colors border ${isActive
          ? "bg-[#D98A2B]/14 text-[#F4EFEA] font-semibold border-[#D98A2B]/40"
          : "text-[#B8B0A6] font-medium hover:text-[#F4EFEA] hover:bg-[#221F1C] border-transparent"
        } ${collapsed ? "justify-center px-0" : ""}`
      }
    >
      {({ isActive }) => (
        <>
          <item.icon
            size={18}
            aria-hidden="true"
            className={`flex-shrink-0 ${isActive ? "text-[#E59D42]" : "text-[#91887E] group-hover:text-[#F4EFEA]"
              }`}
          />
          {!collapsed && <span className="truncate leading-none">{item.name}</span>}
        </>
      )}
    </NavLink>
  );
}

function NavItemSubmenu({
  item,
  collapsed,
  expanded,
  onToggle,
  onNavigate,
}: {
  item: NavItem;
  collapsed: boolean;
  expanded: boolean;
  onToggle: () => void;
  onNavigate?: () => void;
}) {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          if (collapsed) {
            navigate(item.path);
            onNavigate?.();
          } else {
            onToggle();
          }
        }}
        aria-expanded={!collapsed ? expanded : undefined}
        aria-label={collapsed ? item.name : undefined}
        title={collapsed ? item.name : undefined}
        className={`group w-full flex items-center gap-3 min-h-[42px] px-3 py-2 rounded-[8px] text-sm font-medium transition-colors border ${expanded && !collapsed
            ? "bg-[#221F1C] text-[#F4EFEA] border-[#3F3A34]"
            : "text-[#B8B0A6] hover:text-[#F4EFEA] hover:bg-[#221F1C] border-transparent"
          } ${collapsed ? "justify-center px-0" : ""}`}
      >
        <item.icon
          size={18}
          aria-hidden="true"
          className={`flex-shrink-0 ${expanded && !collapsed ? "text-[#E59D42]" : "text-[#91887E] group-hover:text-[#F4EFEA]"
            }`}
        />

        {!collapsed && (
          <>
            <span className="flex-1 text-left truncate leading-none">{item.name}</span>
            <ChevronDown
              size={14}
              aria-hidden="true"
              className={`flex-shrink-0 text-[#91887E] transition-transform duration-150 ${expanded ? "rotate-180" : ""
                }`}
            />
          </>
        )}
      </button>

      {!collapsed && expanded && (
        <div className="mt-1 ml-4 pl-3 border-l border-[#2E2A26] space-y-0.5">
          {item.submenu!.map((sub) => {
            const currentFull = location.pathname + location.search;
            const isSubActive = sub.path.includes("?")
              ? currentFull === sub.path
              : location.pathname === sub.path && !location.search;

            return (
              <NavLink
                key={sub.name}
                to={sub.path}
                end
                onClick={onNavigate}
                className={`group flex items-center gap-2.5 min-h-[36px] px-2.5 py-1.5 rounded-[7px] text-xs transition-colors border ${isSubActive
                    ? "bg-[#D98A2B]/14 text-[#F4EFEA] font-semibold border-[#D98A2B]/35"
                    : "text-[#91887E] font-medium hover:text-[#F4EFEA] hover:bg-[#221F1C] border-transparent"
                  }`}
              >
                <sub.icon
                  size={14}
                  aria-hidden="true"
                  className={`flex-shrink-0 ${isSubActive ? "text-[#E59D42]" : "text-[#91887E] group-hover:text-[#B8B0A6]"
                    }`}
                />
                <span className="truncate leading-none">{sub.name}</span>
              </NavLink>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function Sidebar({ isMobileDrawer = false, onCloseDrawer }: SidebarProps) {
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();

  const collapsedState = useUIStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const collapsed = isMobileDrawer ? false : collapsedState;

  const { unreadCount, toggle: toggleNotifications } = useNotificationBell();

  const [expanded, setExpanded] = useState<string | null>(null);

  const handleLogout = () => {
    logout();
    onCloseDrawer?.();
    navigate("/", { replace: true });
  };

  const toggleSection = (name: string) =>
    setExpanded((prev) => (prev === name ? null : name));

  const menuSections: NavSection[] = [
    {
      title: "Inicio",
      items: [{ name: "Dashboard", path: PATHS.DASHBOARD, icon: LayoutDashboard }],
    },
    {
      title: "Operación",
      items: [
        { name: "Pedidos", path: PATHS.ORDERS, icon: ClipboardList },
        { name: "Mesas", path: PATHS.TABLES, icon: Armchair },
        { name: "Reservas", path: PATHS.RESERVATIONS, icon: CalendarDays },
        { name: "Descuentos", path: PATHS.DISCOUNTS, icon: Percent },
      ],
    },
    {
      title: "Carta y stock",
      items: [
        { name: "Productos", path: PATHS.PRODUCTS, icon: Wine },
        { name: "Menús", path: PATHS.MENUS, icon: UtensilsCrossed },
        { name: "Inventario", path: PATHS.INVENTORY, icon: Package },
        {
          name: "Recetario",
          path: PATHS.RECIPES,
          icon: BookOpen,
          submenu: [
            { name: "Recetario general", path: PATHS.RECIPES, icon: BookOpen },
            { name: "Barra y cócteles", path: `${PATHS.RECIPES}?type=drink`, icon: Wine },
            { name: "Cocina y platos", path: `${PATHS.RECIPES}?type=food`, icon: ChefHat },
            { name: "Escandallos", path: `${PATHS.RECIPES}?view=dashboard`, icon: BarChart3 },
          ],
        },
      ],
    },
    {
      title: "Administración",
      items: [
        {
          name: "Personal",
          path: PATHS.EMPLOYEES,
          icon: Users,
          submenu: [
            { name: "Directorio", path: PATHS.EMPLOYEES, icon: Users },
            { name: "Turnos y asistencia", path: PATHS.EMPLOYEES_SHIFTS, icon: Clock },
            { name: "Roles y permisos", path: PATHS.EMPLOYEES_ROLES, icon: Shield },
            { name: "Métricas de equipo", path: PATHS.EMPLOYEES_DASHBOARD, icon: BarChart3 },
          ],
        },
        { name: "Portal web", path: PATHS.WEB, icon: Globe },
        { name: "Ruleta", path: PATHS.ROULETTE, icon: Dices },
        { name: "Recompensas", path: PATHS.REWARDS, icon: Gift },
        { name: "Configuración", path: PATHS.SETTINGS, icon: Settings },
      ],
    },
  ]
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => canAccessPath(user?.role, item.path)),
    }))
    .filter((section) => section.items.length > 0);

  return (
    <aside className="h-full w-full flex flex-col bg-[#191715] border-r border-[#2E2A26]">
      {/* Marca y boton de colapso */}
      <div
        className={`flex items-center h-14 border-b border-[#2E2A26] flex-shrink-0 ${collapsed ? "justify-center px-2" : "justify-between px-4"
          }`}
      >
        {!collapsed && (
          <span className="text-sm font-bold tracking-wide text-[#F4EFEA] truncate">
            Bartender
          </span>
        )}

        {isMobileDrawer ? (
          <button
            type="button"
            onClick={onCloseDrawer}
            aria-label="Cerrar menú"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#B8B0A6] hover:text-[#F4EFEA] hover:bg-[#221F1C] transition-colors"
          >
            <X size={18} aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={toggleSidebar}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expandir barra lateral" : "Colapsar barra lateral"}
            title={collapsed ? "Expandir menú" : "Colapsar menú"}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#91887E] hover:text-[#F4EFEA] hover:bg-[#221F1C] transition-colors"
          >
            <ChevronLeft
              size={16}
              aria-hidden="true"
              className={`transition-transform duration-200 ${collapsed ? "rotate-180" : ""}`}
            />
          </button>
        )}
      </div>

      {/* Navegacion */}
      <nav
        aria-label="Navegación principal"
        className={`flex-1 overflow-y-auto py-3 space-y-4 dash-scrollbar ${collapsed ? "px-2" : "px-3"
          }`}
      >
        {menuSections.map((section) => (
          <div key={section.title} className="space-y-1">
            {!collapsed ? (
              <p className="text-xs font-semibold text-[#91887E] px-3 pb-1">
                {section.title}
              </p>
            ) : (
              <div className="h-px bg-[#2E2A26] my-2 mx-1" />
            )}

            <div className="space-y-0.5">
              {section.items.map((item) =>
                item.submenu ? (
                  <NavItemSubmenu
                    key={item.name}
                    item={item}
                    collapsed={collapsed}
                    expanded={expanded === item.name}
                    onToggle={() => toggleSection(item.name)}
                    onNavigate={onCloseDrawer}
                  />
                ) : (
                  <NavItemLink
                    key={item.name}
                    item={item}
                    collapsed={collapsed}
                    onNavigate={onCloseDrawer}
                  />
                )
              )}
            </div>
          </div>
        ))}
      </nav>

      {/* Pie del sidebar con controles reales */}
      <div className="border-t border-[#2E2A26] p-2 space-y-1 flex-shrink-0">
        <button
          type="button"
          onClick={() => {
            toggleNotifications();
            onCloseDrawer?.();
          }}
          aria-label={
            unreadCount > 0
              ? `Notificaciones (${unreadCount} sin leer)`
              : "Notificaciones"
          }
          title={collapsed ? "Notificaciones" : undefined}
          className={`w-full flex items-center gap-3 min-h-[42px] px-3 py-2 rounded-[8px] text-sm font-medium text-[#B8B0A6] hover:text-[#F4EFEA] hover:bg-[#221F1C] transition-colors ${collapsed ? "justify-center px-0" : ""
            }`}
        >
          <span className="relative flex-shrink-0">
            <Bell size={17} aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#D98A2B] text-[#121110] text-[10px] font-bold flex items-center justify-center dash-tabular">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </span>
          {!collapsed && <span>Notificaciones</span>}
        </button>

        <button
          type="button"
          onClick={handleLogout}
          aria-label={collapsed ? "Cerrar sesión" : undefined}
          title={collapsed ? "Cerrar sesión" : undefined}
          className={`w-full flex items-center gap-3 min-h-[42px] px-3 py-2 rounded-[8px] text-sm font-medium text-[#EA7A77] hover:bg-[#D9534F]/12 transition-colors ${collapsed ? "justify-center px-0" : ""
            }`}
        >
          <LogOut size={17} aria-hidden="true" className="flex-shrink-0" />
          {!collapsed && <span>Cerrar sesión</span>}
        </button>
      </div>
    </aside>
  );
}
