import { useEffect, useRef, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import Sidebar from "../components/ui/Sidebar";
import Header from "../components/ui/Header";
import { useUIStore } from "../store/uiStore";
import { useThemeStore } from "../store/themeStore";
import "../styles/dashboard-theme.css";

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

  const isDashboardRoute =
    location.pathname === "/dashboard" || location.pathname.startsWith("/dashboard/");
  const appliedTheme = isDashboardRoute ? theme : "dark";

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
        {/* Sidebar fijo en escritorio */}
        <div
          className={`hidden lg:block ${collapsed ? "w-[68px]" : "w-[236px]"
            } transition-[width] duration-200 flex-shrink-0`}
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
                className="fixed inset-0 bg-black/55"
              />
                <div className="relative z-10 w-[264px] max-w-[85vw] h-full">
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
                    showThemeToggle={isDashboardRoute}
                  />
                </header>

                  <main
                    className={`flex-1 min-w-0 min-h-0 overflow-y-auto overflow-x-hidden dash-scrollbar ${isDashboardRoute ? "bg-[var(--dash-bg)]" : "bg-[#0D1117]"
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
