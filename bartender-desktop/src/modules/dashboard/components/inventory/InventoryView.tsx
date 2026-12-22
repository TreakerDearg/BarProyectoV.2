import type { DashboardMode, DashboardStats } from "../../types/dashboard.types";
import type { DashboardPermissions } from "../../../../utils/permissions";
import InventorySummaryCards from "./InventorySummaryCards";
import RestockQueueList from "./RestockQueueList";

interface InventoryViewProps {
  data: DashboardStats;
  mode: DashboardMode;
  loading: boolean;
  permissions: DashboardPermissions;
  onNavigate: (path: string) => void;
}

export default function InventoryView({
  data,
  mode,
  loading,
  permissions,
  onNavigate,
}: InventoryViewProps) {
  const inv = data.inventory;

  return (
    <div className="space-y-4">
      <InventorySummaryCards
        inventory={inv}
        mode={mode}
        permissions={permissions}
        loading={loading}
      />

      {mode !== "simple" && inv?.bySector && (
        <section className="dash-panel px-5 py-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--dash-border)]">
            {[
              { key: "bar" as const, label: "Barra" },
              { key: "kitchen" as const, label: "Cocina" },
              { key: "general" as const, label: "Depósito general" },
            ].map((sec, idx) => {
              const info = inv.bySector[sec.key];
              return (
                <div key={sec.key} className={idx > 0 ? "pt-3 sm:pt-0 sm:pl-4" : ""}>
                  <p className="text-xs font-semibold text-[var(--dash-text-muted)]">
                    {sec.label}
                  </p>
                  <p className="text-sm font-semibold text-[var(--dash-text)] mt-1 dash-tabular">
                    {info.outOfStock} agotados · {info.lowStock} bajos
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <RestockQueueList
        items={inv?.criticalItems ?? []}
        totalCritical={inv?.totalCritical ?? 0}
        mode={mode}
        loading={loading}
        onNavigate={onNavigate}
      />
    </div>
  );
}
