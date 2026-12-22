import type { DashboardMode, DashboardStats } from "../../types/dashboard.types";
import type { LiveActivityItem } from "../../store/dashboardStore";
import type { DashboardPermissions } from "../../../../utils/permissions";
import ShiftQuickStrip from "./ShiftQuickStrip";
import ServiceHeroPanel from "./ServiceHeroPanel";
import ReservationsAgendaCard from "./ReservationsAgendaCard";
import StockWatchMiniCard from "./StockWatchMiniCard";
import ActiveStaffCard from "./ActiveStaffCard";
import DynamicPricingCard from "./DynamicPricingCard";
import ActivityTimelineCard from "./ActivityTimelineCard";
import SalesTrendChart from "../analytics/SalesTrendChart";
import TopProductsRank from "../analytics/TopProductsRank";

interface OperationViewProps {
  data: DashboardStats;
  mode: DashboardMode;
  loading: boolean;
  permissions: DashboardPermissions;
  activities: LiveActivityItem[];
  onNavigate: (path: string) => void;
  onOpenInventory: () => void;
}

export default function OperationView({
  data,
  mode,
  loading,
  permissions,
  activities,
  onNavigate,
  onOpenInventory,
}: OperationViewProps) {
  return (
    <div className="space-y-4">
      <ShiftQuickStrip data={data} permissions={permissions} loading={loading} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-7">
          <ServiceHeroPanel
            data={data}
            permissions={permissions}
            loading={loading}
            onNavigate={onNavigate}
          />
        </div>
        <div className="xl:col-span-5">
          <ReservationsAgendaCard
            reservations={data.recentReservations}
            totalToday={data.reservationsToday}
            loading={loading}
            onNavigate={onNavigate}
          />
        </div>
      </div>

      {mode !== "simple" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          <div className="xl:col-span-8 space-y-4">
            {permissions.canViewSalesData && (
              <SalesTrendChart
                salesData={data.salesData}
                totalSales={data.periodSales}
                salesTrend={data.trends?.salesPct}
                loading={loading}
              />
            )}

            {mode === "advanced" && (
              <TopProductsRank
                topDrinks={data.topDrinks}
                topFoods={data.topFoods}
                loading={loading}
                showRevenue={permissions.canViewSalesData}
              />
            )}
          </div>

          <div className="xl:col-span-4 space-y-4">
            {permissions.canViewInventoryData && (
              <StockWatchMiniCard
                inventory={data.inventory}
                onOpenInventory={onOpenInventory}
              />
            )}

            {permissions.canViewFinancialData && (
              <DynamicPricingCard onNavigate={onNavigate} />
            )}

            {permissions.canViewStaffData && (
              <ActiveStaffCard
                canManageStaff={permissions.canViewStaffData}
                onNavigate={onNavigate}
              />
            )}

            <ActivityTimelineCard
              activities={activities}
              reservations={data.recentReservations}
            />
          </div>
        </div>
      )}
    </div>
  );
}
