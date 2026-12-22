import { X, AlertOctagon, AlertTriangle, Info } from "lucide-react";
import { useDashboardStore } from "../../store/dashboardStore";

export default function DashboardAlertsBar() {
  const alerts = useDashboardStore((s) => s.alerts);
  const dismissAlert = useDashboardStore((s) => s.dismissAlert);

  if (alerts.length === 0) return null;

  const top = alerts[0];

  const styles = {
    high: {
      wrapper: "border-[#D9534F]/50 bg-[#D9534F]/12 text-[#F4EFEA]",
      icon: "text-[#EA7A77]",
      badge: "bg-[#D9534F]/20 text-[#EA7A77]",
      Icon: AlertOctagon,
    },
    medium: {
      wrapper: "border-[#D98A2B]/45 bg-[#D98A2B]/12 text-[#F4EFEA]",
      icon: "text-[#E59D42]",
      badge: "bg-[#D98A2B]/20 text-[#E59D42]",
      Icon: AlertTriangle,
    },
    low: {
      wrapper: "border-[#5A92B8]/40 bg-[#5A92B8]/12 text-[#F4EFEA]",
      icon: "text-[#7EB3D6]",
      badge: "bg-[#5A92B8]/20 text-[#7EB3D6]",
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
        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#B8B0A6] hover:text-[#F4EFEA] hover:bg-white/5 transition-colors flex-shrink-0"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
