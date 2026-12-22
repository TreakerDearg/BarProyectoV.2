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
        `group w-full flex items-center gap-3 min-h-[42px] px-3 py-2 rounded-[8px] text-sm transition-colors border ${
          isActive
            ? "bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)] font-semibold border-[var(--dash-accent-border)]"
            : "text-[var(--dash-text-secondary)] font-medium hover:text-[var(--dash-text)] hover:bg-[var(--dash-surface-hover)] border-transparent"
        } ${collapsed ? "justify-center px-0" : ""}`
      }
    >
      {({ isActive }) => (
        <>
          <item.icon
            size={18}
            aria-hidden="true"
            className={`flex-shrink-0 ${
              isActive
                ? "text-[var(--dash-accent)]"
                : "text-[var(--dash-text-muted)] group-hover:text-[var(--dash-text)]"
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
    <div className="w-full">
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
        className={`group w-full flex items-center gap-3 min-h-[42px] px-3 py-2 rounded-[8px] text-sm font-medium transition-colors border ${
          expanded && !collapsed
            ? "bg-[var(--dash-surface-elevated)] text-[var(--dash-text)] border-[var(--dash-border-strong)]"
            : "text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-surface-hover)] border-transparent"
        } ${collapsed ? "justify-center px-0" : ""}`}
      >
        <item.icon
          size={18}
          aria-hidden="true"
          className={`flex-shrink-0 ${
            expanded && !collapsed
              ? "text-[var(--dash-accent)]"
              : "text-[var(--dash-text-muted)] group-hover:text-[var(--dash-text)]"
          }`}
        />

        {!collapsed && (
          <>
            <span className="flex-1 text-left truncate leading-none">{item.name}</span>
            <ChevronDown
              size={14}
              aria-hidden="true"
              className={`flex-shrink-0 text-[var(--dash-text-muted)] transition-transform duration-150 ${
                expanded ? "rotate-180" : ""
              }`}
            />
          </>
        )}
      </button>

      {!collapsed && expanded && (
        <div className="mt-1 ml-4 pl-3 border-l border-[var(--dash-border)] flex flex-col space-y-0.5">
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
                className={`group w-full flex items-center gap-2.5 min-h-[36px] px-2.5 py-1.5 rounded-[7px] text-xs transition-colors border ${
                  isSubActive
                    ? "bg-[var(--dash-accent-tint)] text-[var(--dash-accent-text)] font-semibold border-[var(--dash-accent-border)]"
                    : "text-[var(--dash-text-muted)] font-medium hover:text-[var(--dash-text)] hover:bg-[var(--dash-surface-hover)] border-transparent"
                }`}
              >
                <sub.icon
                  size={14}
                  aria-hidden="true"
                  className={`flex-shrink-0 ${
                    isSubActive
                      ? "text-[var(--dash-accent)]"
                      : "text-[var(--dash-text-muted)] group-hover:text-[var(--dash-text-secondary)]"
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
    <aside className="flex flex-col h-full w-full overflow-hidden bg-[var(--dash-surface)] border-r border-[var(--dash-border)]">
      {/* Cabecera fija de marca */}
      <div
        className={`flex items-center h-14 w-full border-b border-[var(--dash-border)] flex-shrink-0 ${
          collapsed ? "justify-center px-2" : "justify-between px-4"
        }`}
      >
        {!collapsed && (
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--dash-gold)] flex-shrink-0" aria-hidden="true" />
            <span className="text-base font-bold tracking-tight text-[var(--dash-text)] truncate">
              Bartender
            </span>
          </div>
        )}

        {isMobileDrawer ? (
          <button
            type="button"
            onClick={onCloseDrawer}
            aria-label="Cerrar menú"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-surface-hover)] transition-colors"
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
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-surface-hover)] transition-colors"
          >
            <ChevronLeft
              size={16}
              aria-hidden="true"
              className={`transition-transform duration-200 ${collapsed ? "rotate-180" : ""}`}
            />
          </button>
        )}
      </div>

      {/* Lista vertical estricta */}
      <nav
        aria-label="Navegación principal"
        className={`flex-1 min-h-0 w-full flex flex-col overflow-y-auto overflow-x-hidden py-3 space-y-4 dash-scrollbar ${
          collapsed ? "px-2" : "px-3"
        }`}
      >
        {menuSections.map((section) => (
          <div key={section.title} className="w-full shrink-0 flex flex-col space-y-1">
            {!collapsed ? (
              <p className="text-xs font-semibold text-[var(--dash-text-muted)] px-3 pb-1">
                {section.title}
              </p>
            ) : (
              <div className="h-px bg-[var(--dash-border)] my-2 mx-1" />
            )}

            <div className="w-full flex flex-col space-y-0.5">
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

      {/* Pie fijo */}
      <div className="w-full border-t border-[var(--dash-border)] p-2 space-y-1 flex-shrink-0">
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
          className={`w-full flex items-center gap-3 min-h-[42px] px-3 py-2 rounded-[8px] text-sm font-medium text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-surface-hover)] transition-colors ${
            collapsed ? "justify-center px-0" : ""
          }`}
        >
          <span className="relative flex-shrink-0">
            <Bell size={17} aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--dash-accent)] text-[var(--dash-on-accent)] text-[10px] font-bold flex items-center justify-center dash-tabular">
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
          className={`w-full flex items-center gap-3 min-h-[42px] px-3 py-2 rounded-[8px] text-sm font-medium text-[var(--dash-danger-text)] hover:bg-[var(--dash-danger-tint)] transition-colors ${
            collapsed ? "justify-center px-0" : ""
          }`}
        >
          <LogOut size={17} aria-hidden="true" className="flex-shrink-0" />
          {!collapsed && <span>Cerrar sesión</span>}
        </button>
      </div>
    </aside>
  );
}
