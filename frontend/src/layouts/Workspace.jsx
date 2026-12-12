import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  ScanBarcode,
  LayoutDashboard,
  Settings,
  Package,
  Receipt,
  Users,
  BarChart3,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  SlidersHorizontal,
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
    ["/pos", "billing", Receipt],
    ["/products", "products", Package],
    ["/scanner", "scannerTitle", ScanBarcode],
    ["/invoices", "invHistory", Receipt],
    ["/customers", "custTitle", Users],
    ["/reports", "repTitle", BarChart3],
    ["/settings", "settings", Settings],
  ];
  const [more, setMore] = useState(false),
    [headerOpen, setHeaderOpen] = useState(false);
  const location = useLocation();
  useEffect(() => {
    setMore(false);
    setHeaderOpen(false);
  }, [location.pathname, location.search]);
  const primary = ["/dashboard", "/pos", "/scanner", "/products"];
  const links = (items = nav) =>
    items.map(([to, label, Icon]) => (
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
        <nav aria-label={t("dashboard")}>{links()}</nav>
        <div className="bf-side-footer">
          <Link to="/" className="bf-nav bf-site-link">
            <ScanBarcode size={19} />
            <span>{t("polishWebsite")}</span>
          </Link>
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
          <Link to="/dashboard" className="bf-mobile-brand bf-polish-brand">
            <span className="bf-polish-mark">
              <ScanBarcode size={23} />
            </span>
            <span className="bf-polish-wordmark">
              <b>
                billflow<span>.</span>
              </b>
              <small title={store.name}>{store.name}</small>
            </span>
          </Link>
          <div className="bf-desktop-title">{store.name}</div>
          <button
            type="button"
            className="bf-mobile-controls-button"
            aria-label={t("polishControls")}
            aria-expanded={headerOpen}
            aria-controls="bf-header-controls"
            onClick={() => setHeaderOpen((v) => !v)}
          >
            <SlidersHorizontal size={20} />
          </button>
          <div
            id="bf-header-controls"
            className={"bf-header-controls " + (headerOpen ? "is-open" : "")}
          >
            <Preferences />
            <Link to="/" className="bf-outline bf-mobile-site">
              {t("polishWebsite")}
            </Link>
            <button
              type="button"
              className="bf-mobile-logout bf-outline"
              onClick={async () => {
                try {
                  await logout();
                } catch {
                  setError(true);
                }
              }}
            >
              <LogOut size={18} />
              {t("logout")}
            </button>
          </div>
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
      {more && (
        <nav id="bf-more-nav" className="bf-more-nav" aria-label={t("pwaMore")}>
          {links(nav.filter(([to]) => !primary.includes(to)))}
        </nav>
      )}
      <nav className="bf-bottom" aria-label={t("dashboard")}>
        {links(nav.filter(([to]) => primary.includes(to)))}
        <button
          type="button"
          className={"bf-nav " + (more ? "active" : "")}
          aria-expanded={more}
          aria-controls="bf-more-nav"
          onClick={() => setMore((v) => !v)}
        >
          <Menu size={19} />
          <span>{t("pwaMore")}</span>
        </button>
      </nav>
    </div>
  );
}
