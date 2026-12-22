import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { canAccessPath } from "../config/accessControl";

/* ==============================
   PAGES PUBLIC
============================== */
import Login from "../modules/auth/pages/Login";

/* ==============================
   CORE MODULES
============================== */
import Dashboard from "../modules/dashboard/pages/Dashboard";

import ProductsPage from "../modules/products/pages/ProductsPage";
import MenusPage from "../modules/menus/pages/MenusPage";
import InventoryPage from "../modules/inventory/pages/InventoryPage";
import RecipeMasterPage from "../modules/recipes/pages/RecipeMasterPage";
import TablesPage from "../modules/tables/pages/TablesPage";
import ReservationsPage from "../modules/reservations/pages/ReservationsPage";
import RoulettePage from "../modules/roulette/pages/RoulettePage";
import RewardsPage  from "../modules/rewards/pages/RewardsPage";
import OrdersPage from "../modules/orders/pages/OrdersPage";
import DiscountsSuite from "../modules/discounts/pages/DiscountsSuite";
import DiscountEventsPage from "../modules/discounts/pages/DiscountEventsPage";
import DynamicPricingPage from "../modules/discounts/pages/DynamicPricingPage";
import DiscountPage from "../modules/discounts/pages/DiscountPage";
import PromotionsPage from "../modules/promotions/pages/PromotionsPage";

/* ==============================
   ADMIN MODULE ROUTES
============================== */
import { adminRoutes } from "./admin.routes";

/* ==============================
   PRIVATE ROUTE GUARD
============================== */
const PrivateRoute = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  if (!isAuthenticated) return <Navigate to="/" replace />;
  if (user?.role === "client") return <Navigate to="/" replace />;
  return <Outlet />;
};

const RoleRoute = ({ path }: { path: string }) => {
  const user = useAuthStore((state) => state.user);
  return canAccessPath(user?.role, path) ? <Outlet /> : <Navigate to="/dashboard" replace />;
};

/* ==============================
   DASHBOARD LAYOUT WRAPPER
============================== */
import DashboardLayout from "../layouts/DashboardLayout";

const DashboardRoutes = () => {
  return (
    <DashboardLayout>
      <Outlet />
    </DashboardLayout>
  );
};

/* ==============================
   APP ROUTER
============================== */
export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>

        {/* ================= PUBLIC ================= */}
        <Route path="/" element={<Login />} />

        {/* ================= PRIVATE ================= */}
        <Route element={<PrivateRoute />}>

          {/* WRAPPED LAYOUT */}
          <Route element={<DashboardRoutes />}>

            {/* ================= CORE SYSTEM ================= */}
            <Route element={<RoleRoute path="/dashboard" />}>
              <Route path="/dashboard" element={<Dashboard />} />
            </Route>
            <Route element={<RoleRoute path="/products" />}>
              <Route path="/products" element={<ProductsPage />} />
            </Route>
            <Route element={<RoleRoute path="/menus" />}>
              <Route path="/menus" element={<MenusPage />} />
            </Route>
            <Route element={<RoleRoute path="/orders" />}>
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/orders/history" element={<OrdersPage />} />
            </Route>
            <Route element={<RoleRoute path="/discounts" />}>
              <Route path="/discounts" element={<DiscountsSuite />} />
              <Route path="/discounts/events" element={<DiscountEventsPage />} />
              <Route path="/discounts/dynamic" element={<DynamicPricingPage />} />
              <Route path="/discounts/apply" element={<DiscountPage />} />
            </Route>

            {/* ── PROMOTIONS ─────────────────────────────────── */}
            <Route element={<RoleRoute path="/promotions" />}>
              <Route path="/promotions" element={<PromotionsPage />} />
            </Route>
            <Route element={<RoleRoute path="/reservations" />}>
              <Route path="/reservations" element={<ReservationsPage />} />
            </Route>
            <Route element={<RoleRoute path="/tables" />}>
              <Route path="/tables" element={<TablesPage />} />
            </Route>
            <Route element={<RoleRoute path="/inventory" />}>
              <Route path="/inventory" element={<InventoryPage />} />
            </Route>
            <Route element={<RoleRoute path="/recipes" />}>
              <Route path="/recipes" element={<RecipeMasterPage />} />
              <Route path="/recipes/new" element={<RecipeMasterPage />} />
              <Route path="/recipes/:id" element={<RecipeMasterPage />} />
              <Route path="/recipes/edit/:id" element={<RecipeMasterPage />} />
            </Route>
            <Route element={<RoleRoute path="/roulette" />}>
              <Route path="/roulette" element={<RoulettePage />} />
            </Route>
            <Route element={<RoleRoute path="/rewards" />}>
              <Route path="/rewards" element={<RewardsPage />} />
            </Route>

            {/* ================= ADMIN MODULE (DYNAMIC) ================= */}
            {adminRoutes.map((route) => (
              <Route key={route.path} element={<RoleRoute path={route.path} />}>
                <Route path={route.path} element={<route.element />} />
              </Route>
            ))}

          </Route>
        </Route>

        {/* ================= FALLBACK ================= */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />

      </Routes>
    </BrowserRouter>
  );
}
