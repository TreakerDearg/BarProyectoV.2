import type { DashboardMode, DashboardStats } from "../../types/dashboard.types";
import type { DashboardPermissions } from "../../../../utils/permissions";
import InventorySummaryCards from "./InventorySummaryCards";
import SectorHealthStrip from "./SectorHealthStrip";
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
        <SectorHealthStrip bySector={inv.bySector} />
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
