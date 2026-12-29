import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { useSalonUiStore } from "../../../store/salonUiStore";
import { useAuthStore } from "../../../store/authStore";
import { discountService } from "../services/discountService";
import { pricingService } from "../services/pricingService";
import { getPromotions } from "../../promotions/services/promotionService";
import DiscountsToolbar, {
  type DiscountView,
} from "../components/header/DiscountsToolbar";
import DiscountPage from "./DiscountPage";
import DynamicPricingPage from "./DynamicPricingPage";
import PromotionsPage from "./PromotionsPage";
import DiscountEventsPage from "./DiscountEventsPage";

const VALID_VIEWS = new Set<DiscountView>([
  "manual",
  "dynamic-pricing",
  "promotions",
  "events",
]);

export default function DiscountsSuite() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { mode: salonMode, setMode: setSalonMode } = useSalonUiStore();
  const user = useAuthStore((s) => s.user);
  const isAdminOrManager = user?.role === "admin" || user?.role === "manager";

  const paramView = searchParams.get("view") as DiscountView;
  const currentView: DiscountView = VALID_VIEWS.has(paramView) ? paramView : "manual";

  const [pendingCount, setPendingCount] = useState(0);
  const [approvalsOpen, setApprovalsOpen] = useState(false);
  const [summaryText, setSummaryText] = useState(
    "Descuentos manuales, multiplicador dinámico y promociones en tiempo real"
  );

  const loadHeaderSummary = useCallback(async () => {
    try {
      const [mult, promos, pending] = await Promise.all([
        pricingService.getGlobalMultiplier().catch(() => 1.0),
        getPromotions().catch(() => []),
        isAdminOrManager
          ? discountService.getPendingApprovals().catch(() => [])
          : Promise.resolve([]),
      ]);
      const activePromos = promos.filter((p) => p.isActive).length;
      setPendingCount(pending.length);
      setSummaryText(
        `Multiplicador ${Number(mult).toFixed(2)}x · ${activePromos} promociones activas · Sincronizado con Web y App`
      );
    } catch {
      // Silencio controlado
    }
  }, [isAdminOrManager]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [mult, promos, pending] = await Promise.all([
          pricingService.getGlobalMultiplier().catch(() => 1.0),
          getPromotions().catch(() => []),
          isAdminOrManager
            ? discountService.getPendingApprovals().catch(() => [])
            : Promise.resolve([]),
        ]);
        if (cancelled) return;
        const activePromos = promos.filter((p) => p.isActive).length;
        setPendingCount(pending.length);
        setSummaryText(
          `Multiplicador ${Number(mult).toFixed(2)}x · ${activePromos} promociones activas · Sincronizado con Web y App`
        );
      } catch {
        // Silencio controlado
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAdminOrManager, currentView]);

  const handleViewChange = (view: DiscountView) => {
    setSearchParams({ view }, { replace: true });
  };

  return (
    <div className="min-h-full p-4 sm:p-6 space-y-5 text-[var(--dash-text)]">
      <DiscountsToolbar
        currentView={currentView}
        onViewChange={handleViewChange}
        salonMode={salonMode}
        onModeChange={setSalonMode}
        pendingCount={pendingCount}
        onOpenApprovals={
          isAdminOrManager
            ? () => {
                if (currentView !== "manual") handleViewChange("manual");
                setApprovalsOpen(true);
              }
            : undefined
        }
        onRefresh={loadHeaderSummary}
        summaryText={summaryText}
      />

      <div>
        {currentView === "manual" && (
          <DiscountPage
            onPendingCountChange={setPendingCount}
            externalApprovalsOpen={approvalsOpen}
            onCloseExternalApprovals={() => setApprovalsOpen(false)}
          />
        )}
        {currentView === "dynamic-pricing" && <DynamicPricingPage />}
        {currentView === "promotions" && <PromotionsPage />}
        {currentView === "events" && <DiscountEventsPage />}
      </div>
    </div>
  );
}
