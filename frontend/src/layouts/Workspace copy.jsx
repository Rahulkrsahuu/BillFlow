import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  ScanBarcode,
  LayoutDashboard,
  Settings,
  Package,
  Receipt,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../providers/AuthProvider";
import Preferences from "../components/Preferences";
export default function Workspace() {
  const { t } = useTranslation();
  const { store, user, logout } = useAuth();
  const [compact, setCompact] = useState(false),
    [error, setError] = useState(false);
  const nav = [
    ["/dashboard", "dashboard", LayoutDashboard],
    ["/products", "products", Package],
    ["/settings", "settings", Settings],
  ];
  const future = [
    ["billing", ScanBarcode],
    ["invoices", Receipt],
  ];
  const links = () =>
    nav.map(([to, label, Icon]) => (
      <NavLink
        key={to}
        to={to}
        title={t(label)}
        className={({ isActive }) => "bf-nav " + (isActive ? "active" : "")}
      >
        <Icon size={19} />
        <span>{t(label)}</span>
      </NavLink>
    ));
  return (
    <div className={"bf-workspace " + (compact ? "compact" : "")}>
      <aside className="bf-sidebar">
        <div className="bf-brand">
          <span className="bf-mark">
            <ScanBarcode size={23} />
          </span>
          <strong>billflow.</strong>
          <button
            aria-label={t("toggleSidebar")}
            onClick={() => setCompact((v) => !v)}
          >
            {compact ? (
              <PanelLeftOpen size={18} />
            ) : (
              <PanelLeftClose size={18} />
            )}
          </button>
        </div>
        <div className="bf-store">
          <span>
            {store.logo ? (
              <img src={store.logo} alt="" />
            ) : (
              store.name.slice(0, 1).toUpperCase()
            )}
          </span>
          <div>
            <b>{store.name}</b>
            <small>{t("workspace")}</small>
          </div>
        </div>
        <nav aria-label={t("dashboard")}>
          {links()}
          <p className="bf-nav-caption">{t("comingNext")}</p>
          {future.map(([label, Icon]) => (
            <div
              className="bf-nav disabled"
              key={label}
              title={t("comingNext")}
            >
              <Icon size={19} />
              <span>{t(label)}</span>
            </div>
          ))}
        </nav>
        <div className="bf-side-footer">
          {!compact && <small>{user.name}</small>}
          <button
            className="bf-nav"
            onClick={async () => {
              try {
                await logout();
              } catch {
                setError(true);
              }
            }}
          >
            <LogOut size={19} />
            <span>{t("logout")}</span>
          </button>
        </div>
      </aside>
      <div className="bf-main">
        <header className="bf-top">
          <div className="bf-mobile-brand">
            <ScanBarcode size={22} /> <b>billflow.</b>
          </div>
          <div className="bf-desktop-title">{store.name}</div>
          <Preferences />
          <button
            className="bf-mobile-logout"
            aria-label={t("logout")}
            onClick={async () => {
              try {
                await logout();
              } catch {
                setError(true);
              }
            }}
          >
            <LogOut size={19} />
          </button>
        </header>
        {error && (
          <p role="alert" className="bf-error">
            {t("authError")}
          </p>
        )}
        <main className="bf-content">
          <Outlet />
        </main>
      </div>
      <nav className="bf-bottom" aria-label={t("dashboard")}>
        {links()}
      </nav>
    </div>
  );
}
