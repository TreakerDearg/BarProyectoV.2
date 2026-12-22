import { useCallback, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { AlertOctagon } from "lucide-react";

import { useDashboard } from "../hooks/useDashboard";
import { useDashboardUiStore } from "../store/dashboardUiStore";
import { useDashboardStore } from "../store/dashboardStore";
import { EMPTY_DASHBOARD } from "../services/dashboardService";
import {
  getAllowedDashboardTabs,
  getAllowedViewModes,
  getDashboardPermissions,
} from "../../../utils/permissions";
import { buildShiftNarrative } from "../utils/shiftNarrative";

import DashboardToolbar from "../components/layout/DashboardToolbar";
import DashboardAlertsBar from "../components/layout/DashboardAlertsBar";
import ShiftPulseBanner from "../components/layout/ShiftPulseBanner";
import SectionState from "../components/shared/SectionState";
import OperationView from "../components/operation/OperationView";
import AnalyticsView from "../components/analytics/AnalyticsView";
import InventoryView from "../components/inventory/InventoryView";

export default function DashboardPage() {
  const navigate = useNavigate();
  const { mode, view, range, setMode, setView, setRange } = useDashboardUiStore();

  const permissions = useMemo(() => getDashboardPermissions(), []);
  const allowedTabs = useMemo(() => getAllowedDashboardTabs(), []);
  const allowedModes = useMemo(() => getAllowedViewModes(), []);

  const activeView = allowedTabs.includes(view) ? view : allowedTabs[0] ?? "operation";
  const activeMode = allowedModes.includes(mode) ? mode : allowedModes[0] ?? "simple";

  useEffect(() => {
    if (view !== activeView) setView(activeView);
  }, [view, activeView, setView]);

  useEffect(() => {
    if (mode !== activeMode) setMode(activeMode);
  }, [mode, activeMode, setMode]);

  const { data, loading, error, lastSync, reload } = useDashboard(activeView, range);
  const liveActivities = useDashboardStore((s) => s.liveActivities);

  const handleRefresh = useCallback(() => {
    reload({ forceRefresh: true });
  }, [reload]);

  const handleNavigate = useCallback(
    (path: string) => {
      navigate(path);
    },
    [navigate]
  );

  const narrative = useMemo(
    () => buildShiftNarrative(data, activeView, range, permissions),
    [data, activeView, range, permissions]
  );

  const safeData = data ?? EMPTY_DASHBOARD;

  return (
    <div className="flex flex-col gap-4 pb-6">
      <DashboardToolbar
        view={activeView}
        mode={activeMode}
        range={range}
        allowedTabs={allowedTabs}
        allowedModes={allowedModes}
        lastSync={lastSync}
        loading={loading}
        onViewChange={setView}
        onModeChange={setMode}
        onRangeChange={setRange}
        onRefresh={handleRefresh}
        onNavigate={handleNavigate}
      />

      <DashboardAlertsBar />

      {error && !loading && !data ? (
        <SectionState
          status="error"
          title="No pudimos cargar el centro de operaciones"
          description={error}
          icon={<AlertOctagon size={24} />}
          actionLabel="Reintentar conexión"
          onAction={handleRefresh}
        />
      ) : (
        <>
          {error && !loading && (
            <SectionState
              status="error"
              title="No se pudo actualizar con el servidor"
              description={`${error}. Mostrando la última lectura disponible.`}
              actionLabel="Reintentar"
              onAction={handleRefresh}
            />
          )}

          <ShiftPulseBanner narrative={narrative} onAction={handleNavigate} />

          {activeView === "operation" && (
            <OperationView
              data={safeData}
              mode={activeMode}
              loading={loading && !data}
              permissions={permissions}
              activities={liveActivities}
              onNavigate={handleNavigate}
              onOpenInventory={() => setView("inventory")}
            />
          )}

          {activeView === "analytics" && (
            <AnalyticsView
              data={safeData}
              mode={activeMode}
              loading={loading && !data}
              permissions={permissions}
            />
          )}

          {activeView === "inventory" && (
            <InventoryView
              data={safeData}
              mode={activeMode}
              loading={loading && !data}
              permissions={permissions}
              onNavigate={handleNavigate}
            />
          )}
        </>
      )}
    </div>
  );
}
