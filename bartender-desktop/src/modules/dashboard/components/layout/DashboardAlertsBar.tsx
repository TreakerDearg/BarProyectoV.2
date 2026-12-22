import { X, AlertOctagon, AlertTriangle, Info } from "lucide-react";
import { useDashboardStore } from "../../store/dashboardStore";

export default function DashboardAlertsBar() {
  const alerts = useDashboardStore((s) => s.alerts);
  const dismissAlert = useDashboardStore((s) => s.dismissAlert);

  if (alerts.length === 0) return null;

  const top = alerts[0];

  const styles = {
    high: {
      wrapper:
        "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-text)]",
      icon: "text-[var(--dash-danger-text)]",
      badge: "bg-[var(--dash-surface)] text-[var(--dash-danger-text)] border border-[var(--dash-danger-border)]",
      Icon: AlertOctagon,
    },
    medium: {
      wrapper:
        "border-[var(--dash-warning-border)] bg-[var(--dash-warning-tint)] text-[var(--dash-text)]",
      icon: "text-[var(--dash-warning-text)]",
      badge: "bg-[var(--dash-surface)] text-[var(--dash-warning-text)] border border-[var(--dash-warning-border)]",
      Icon: AlertTriangle,
    },
    low: {
      wrapper:
        "border-[var(--dash-info-border)] bg-[var(--dash-info-tint)] text-[var(--dash-text)]",
      icon: "text-[var(--dash-info-text)]",
      badge: "bg-[var(--dash-surface)] text-[var(--dash-info-text)] border border-[var(--dash-info-border)]",
      Icon: Info,
    },
  };

  const s = styles[top.severity] ?? styles.low;
  const { Icon } = s;

  return (
    <div
      role="alert"
      aria-live="polite"
      className={`flex items-center justify-between gap-3 px-4 py-3 rounded-[10px] border ${s.wrapper}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <Icon size={18} className={`flex-shrink-0 ${s.icon}`} aria-hidden="true" />
        <p className="text-sm font-medium truncate">{top.message}</p>
        {alerts.length > 1 && (
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-md flex-shrink-0 dash-tabular ${s.badge}`}>
            +{alerts.length - 1} más
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={() => dismissAlert(top.id)}
        aria-label="Cerrar alerta"
        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)] hover:bg-[var(--dash-surface-hover)] transition-colors flex-shrink-0"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
