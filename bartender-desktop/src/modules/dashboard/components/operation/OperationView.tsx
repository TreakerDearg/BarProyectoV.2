import type { DashboardMode, DashboardStats } from "../../types/dashboard.types";
import type { LiveActivityItem } from "../../store/dashboardStore";
import type { DashboardPermissions } from "../../../../utils/permissions";
import ServiceHeroPanel from "./ServiceHeroPanel";
import ReservationsAgendaCard from "./ReservationsAgendaCard";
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
}

export default function OperationView({
  data,
  mode,
  loading,
  permissions,
  activities,
  onNavigate,
}: OperationViewProps) {
  return (
    <div className="space-y-4">
      {/* Hero Asimetrico 7/5: Operacion Resto-Bar (izquierda) + Recepcion/Reservas VIP (derecha) */}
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
