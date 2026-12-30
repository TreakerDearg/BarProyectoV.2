import { useEffect, useRef, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import Sidebar from "../components/ui/Sidebar";
import Header from "../components/ui/Header";
import { useUIStore } from "../store/uiStore";
import { useThemeStore } from "../store/themeStore";

interface Props {
  children: ReactNode;
}

export default function DashboardLayout({ children }: Props) {
  const collapsed = useUIStore((s) => s.sidebarCollapsed);
  const mobileMenuOpen = useUIStore((s) => s.mobileMenuOpen);
  const closeMobileMenu = useUIStore((s) => s.closeMobileMenu);
  const theme = useThemeStore((s) => s.theme);
  const location = useLocation();
  const menuTriggerRef = useRef<HTMLButtonElement | null>(null);

  const isThemedRoute =
    location.pathname === "/dashboard" ||
    location.pathname.startsWith("/dashboard/") ||
    location.pathname === "/orders" ||
    location.pathname.startsWith("/orders/") ||
    location.pathname === "/tables" ||
    location.pathname.startsWith("/tables/") ||
    location.pathname === "/reservations" ||
    location.pathname.startsWith("/reservations/") ||
    location.pathname === "/discounts" ||
    location.pathname.startsWith("/discounts/") ||
    location.pathname === "/promotions" ||
    location.pathname.startsWith("/promotions/") ||
    location.pathname === "/products" ||
    location.pathname.startsWith("/products/") ||
    location.pathname === "/menus" ||
    location.pathname.startsWith("/menus/") ||
    location.pathname === "/inventory" ||
    location.pathname.startsWith("/inventory/") ||
    location.pathname === "/recipes" ||
    location.pathname.startsWith("/recipes/") ||
    location.pathname === "/employees" ||
    location.pathname.startsWith("/employees/") ||
    location.pathname === "/roulette" ||
    location.pathname.startsWith("/roulette/") ||
    location.pathname === "/settings" ||
    location.pathname.startsWith("/settings/") ||
    location.pathname === "/web" ||
    location.pathname.startsWith("/web/") ||
    location.pathname === "/rewards" ||
    location.pathname.startsWith("/rewards/");
  const appliedTheme = isThemedRoute ? theme : "dark";

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeMobileMenu();
        menuTriggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen, closeMobileMenu]);

  return (
    <div
      data-theme={appliedTheme}
      className="dash-shell flex h-screen w-screen overflow-hidden bg-[var(--dash-bg)] text-[var(--dash-text)]"
    >
      {/* Sidebar fijo en escritorio con altura y recorte estrictos */}
      <div
        className={`hidden lg:flex lg:flex-col h-full shrink-0 overflow-hidden transition-[width] duration-200 ${collapsed ? "w-[72px] min-w-[72px]" : "w-[248px] min-w-[248px]"
          }`}
      >
        <Sidebar />
      </div>

      {/* Drawer movil accesible */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Menú de navegación"
        >
          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={() => {
              closeMobileMenu();
              menuTriggerRef.current?.focus();
            }}
            className="fixed inset-0 bg-black/65"
          />
          <div className="relative z-10 w-[264px] max-w-[85vw] h-full flex flex-col overflow-hidden">
            <Sidebar
              isMobileDrawer
              onCloseDrawer={() => {
                closeMobileMenu();
                menuTriggerRef.current?.focus();
              }}
            />
          </div>
        </div>
      )}

      <div className="flex flex-col flex-1 min-w-0 min-h-0 overflow-hidden">
        <header className="flex-shrink-0">
          <Header
            menuTriggerRef={menuTriggerRef}
            showThemeToggle={isThemedRoute}
          />
        </header>

        <main
          className={`flex-1 min-w-0 min-h-0 overflow-y-auto overflow-x-hidden dash-scrollbar ${isThemedRoute ? "bg-[var(--dash-bg)]" : "bg-[#0D1117]"
            }`}
        >
          <div className="w-full h-full p-4 sm:p-5 lg:p-6 flex flex-col">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
