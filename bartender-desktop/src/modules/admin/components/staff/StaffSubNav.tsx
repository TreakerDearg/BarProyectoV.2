import { NavLink } from "react-router-dom";
import { BarChart3, Clock, ShieldCheck, Users } from "lucide-react";

const NAV_ITEMS = [
  { to: "/employees", label: "Directorio", icon: Users, end: true },
  { to: "/employees/shifts", label: "Turnos y asistencia", icon: Clock, end: false },
  { to: "/employees/roles", label: "Roles y permisos", icon: ShieldCheck, end: false },
  { to: "/employees/dashboard", label: "Analítica y auditoría", icon: BarChart3, end: false },
];

export default function StaffSubNav() {
  return (
    <nav
      aria-label="Secciones de personal"
      className="dash-panel p-1.5 flex items-center gap-1 overflow-x-auto"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors border ${
                isActive
                  ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                  : "border-transparent text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-surface-subtle)]"
              }`
            }
          >
            <Icon size={14} aria-hidden="true" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
