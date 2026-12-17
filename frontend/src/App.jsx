import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "./providers/AuthProvider";
import AuthPage from "./pages/AuthPage";
import ResetPassword from "./pages/ResetPassword";
import Onboarding from "./pages/Onboarding";
import Dashboard from "./pages/Dashboard";
import Settings from "./pages/Settings";
import Workspace from "./layouts/Workspace";
import Products from "./pages/Products";
import Scanner from "./pages/Scanner";
import POS from "./pages/POS";
import Customers from "./pages/Customers";
import Reports from "./pages/Reports";
import "./i18n/reportTranslations";
import "./reports.css";
import "./i18n/customerTranslations";
import "./customers.css";
import { InvoiceHistory, InvoiceDetail } from "./pages/Invoices";
import "./i18n/invoiceTranslations";
import "./i18n/posTranslations";
import "./pos.css";
import "./i18n/scannerTranslations";
import "./i18n/productTranslations";
import "./i18n/settingsTranslations";
import "./workspace.css";
import "./invoices.css";
import "./i18n/pwaTranslations";
import "./pwa.css";
import Landing from "./pages/Landing";
import { isStandalone } from "./utils/pwa.mjs";
import "./i18n/polishTranslations";
import "./polish.css";
import PwaStatus from "./components/PwaStatus";
import "./i18n/registerRegional";
import "./i18n/regional.css";
export default function App() {
  const location = useLocation();
  const { user, store, loading, error, checkSession } = useAuth();
  const { t } = useTranslation();
  if (location.pathname === "/")
    return isStandalone() ? (
      <Navigate to="/dashboard" replace />
    ) : (
      <>
        <PwaStatus />
        <Landing user={user} store={store} />
      </>
    );
  if (loading)
    return (
      <>
        <PwaStatus />
        <div className="min-h-screen grid place-items-center">
          <div
            role="status"
            aria-label={t("processing")}
            className="w-10 h-10 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin"
          />
        </div>
      </>
    );
  if (error)
    return (
      <>
        <PwaStatus />
        <div className="min-h-screen grid place-content-center gap-4">
          <p>{t("authError")}</p>
          <button className="bf-button" onClick={checkSession}>
            {t("retry")}
          </button>
        </div>
      </>
    );
  const dest = !user ? "/login" : !store ? "/onboarding" : "/dashboard";
  return (
    <>
      <PwaStatus />
      <Routes>
        <Route
          path="/login"
          element={
            user ? <Navigate to={dest} replace /> : <AuthPage key="login" />
          }
        />
        <Route
          path="/register"
          element={
            user ? (
              <Navigate to={dest} replace />
            ) : (
              <AuthPage key="register" isRegister />
            )
          }
        />
        <Route path="/forgot-password" element={user ? <Navigate to={dest} replace /> : <ResetPassword />} />
        <Route
          path="/onboarding"
          element={
            !user || store ? <Navigate to={dest} replace /> : <Onboarding />
          }
        />
        <Route
          element={
            user && store ? <Workspace /> : <Navigate to={dest} replace />
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/products" element={<Products />} />
          <Route path="/pos" element={<POS />} />
          <Route path="/scanner" element={<Scanner key={location.search} />} />
          <Route
            path="/inventory"
            element={<Navigate to="/products" replace />}
          />
          <Route path="/settings" element={<Settings />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/customers" element={<Customers />} />
          <Route path="/invoices" element={<InvoiceHistory />} />
          <Route path="/invoices/:id" element={<InvoiceDetail />} />
        </Route>
        <Route path="*" element={<Navigate to={dest} replace />} />
      </Routes>
    </>
  );
}
