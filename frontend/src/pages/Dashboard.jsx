import { useEffect, useState, useRef } from "react";
import api from "../services/api";
import { Link } from "react-router-dom";
import {
  Store,
  Receipt,
  Settings,
  ArrowUpRight,
  Package,
  ScanBarcode,
  RefreshCw,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../providers/AuthProvider";
import {
  cartCount,
  inventoryCount,
  invoiceCount,
  indiaDate,
} from "../utils/dashboardCounts.mjs";

const blank = () =>
  Object.fromEntries(
    ["cart", "inventory", "invoices", "today"].map((k) => [
      k,
      { value: null, status: "loading" },
    ]),
  );
const copy = {
  en: {
    cart: "Products in active cart",
    today: "Sales today",
    inventory: "Active products",
    invoices: "Total saved invoices",
    failed: "Could not load count",
    refresh: "Refresh counts",
    loading: "Loading…",
    stale: "Refresh failed · last known count",
  },
  hi: {
    cart: "सक्रिय कार्ट में उत्पाद",
    today: "आज की बिक्री",
    inventory: "सक्रिय उत्पाद",
    invoices: "कुल सहेजे गए बिल",
    failed: "संख्या लोड नहीं हुई",
    refresh: "संख्या रिफ्रेश करें",
    loading: "लोड हो रहा है…",
    stale: "रिफ्रेश विफल · पिछली संख्या",
  },
  "hi-Latn": {
    cart: "Active cart mein products",
    today: "Aaj ki sales",
    inventory: "Active products",
    invoices: "Total saved invoices",
    failed: "Count load nahi hua",
    refresh: "Counts refresh karein",
    loading: "Load ho raha hai…",
    stale: "Refresh fail · pichhla count",
  },
};
export default function Dashboard() {
  const { t, i18n } = useTranslation();
  const { user, store } = useAuth();
  const [counts, setCounts] = useState(blank);
  const [busy, setBusy] = useState(false);
  const refreshRef = useRef(null);
  const labels =
    copy[i18n.language] || copy[i18n.language?.split("-")[0]] || copy.en;
  const locale =
    i18n.language === "hi-Latn" ? "en-IN" : i18n.language || "en-IN";
  const format = new Intl.NumberFormat(locale);
  useEffect(() => {
    const c = new AbortController();
    let pending = false;
    setCounts(blank());
    setBusy(false);
    async function refresh() {
      if (pending || c.signal.aborted) return;
      pending = true;
      setBusy(true);
      const today = indiaDate();
      const jobs = [
        ["cart", "/cart", {}, cartCount],
        ["inventory", "/products", {}, inventoryCount],
        ["invoices", "/billing/invoices", {}, invoiceCount],
        [
          "today",
          "/billing/invoices",
          { from: today, to: today },
          invoiceCount,
        ],
      ];
      try {
        await Promise.all(
          jobs.map(async ([key, url, params, read]) => {
            try {
              const { data } = await api.get(url, { params, signal: c.signal });
              const value = read(data);
              if (!c.signal.aborted)
                setCounts((old) => ({
                  ...old,
                  [key]: { value, status: "ok" },
                }));
            } catch {
              if (!c.signal.aborted)
                setCounts((old) => ({
                  ...old,
                  [key]: { value: old[key].value, status: "error" },
                }));
            }
          }),
        );
      } finally {
        pending = false;
        if (!c.signal.aborted) setBusy(false);
      }
    }
    refreshRef.current = refresh;
    void refresh();
    const onFocus = () => {
      if (!document.hidden) void refresh();
    };
    const timer = setInterval(onFocus, 15000);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      c.abort();
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
      refreshRef.current = null;
    };
  }, [store._id]);
  const number = (key) =>
    counts[key].value === null ? "—" : format.format(counts[key].value);
  const status = (key) =>
    counts[key].status === "error" ? (
      <small role="status" className="bf-muted">
        {counts[key].value === null ? labels.failed : labels.stale}
      </small>
    ) : counts[key].status === "loading" ? (
      <small role="status" className="bf-muted">
        {labels.loading}
      </small>
    ) : null;
  return (
    <>
      <div className="bf-heading">
        <div>
          <p className="bf-muted">
            {t("hello")}, {user.name}
          </p>
          <h1>{t("dashboard")}</h1>
          <p className="bf-muted">{store.name}</p>
        </div>
        <Link className="bf-action" to="/settings">
          <Settings size={18} />
          {t("settings")}
        </Link>
      </div>
      <section className="bf-hero">
        <div>
          <span className="bf-eyebrow">BILLFLOW / {t("workspace")}</span>
          <h2>{t("readyTitle")}</h2>
          <p>{t("readyDescription")}</p>
          <Link to="/settings" className="bf-hero-link">
            {t("setupSettings")} <ArrowUpRight size={16} />
          </Link>
        </div>
        <Store size={82} strokeWidth={1} className="bf-hero-icon" />
      </section>
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          marginBottom: 12,
        }}
      >
        <button
          type="button"
          className="bf-pos-outline"
          disabled={busy}
          onClick={() => void refreshRef.current?.()}
        >
          <RefreshCw size={16} />
          {labels.refresh}
        </button>
      </div>
      <div className="bf-stat-grid" aria-busy={busy}>
        <article className="bf-panel bf-stat">
          <ScanBarcode size={24} />
          <h3>{t("billing")}</h3>
          <strong>{number("cart")}</strong>
          <small>{labels.cart}</small>
          {status("cart")}
          <small>
            {labels.today}: {number("today")}
          </small>
          {status("today")}
          <Link className="bf-link" to="/pos">
            {t("posCart")} <ArrowUpRight size={14} />
          </Link>
        </article>
        <article className="bf-panel bf-stat">
          <Package size={24} />
          <h3>{t("inventory")}</h3>
          <strong>{number("inventory")}</strong>
          <small>{labels.inventory}</small>
          {status("inventory")}
          <Link className="bf-link" to="/products">
            {t("products")} <ArrowUpRight size={14} />
          </Link>
        </article>
        <article className="bf-panel bf-stat">
          <Receipt size={24} />
          <h3>{t("invoices")}</h3>
          <strong>{number("invoices")}</strong>
          <small>{labels.invoices}</small>
          {status("invoices")}
          <Link className="bf-link" to="/invoices">
            {t("invoices")} <ArrowUpRight size={14} />
          </Link>
        </article>
      </div>
      <section className="bf-panel">
        <h2>{t("businessProfile")}</h2>
        <div className="bf-facts">
          <div>
            <small>{t("businessName")}</small>
            <b>{store.name}</b>
          </div>
          <div>
            <small>{t("registrationType")}</small>
            <b>{t(store.taxSettings?.registrationType || "none")}</b>
          </div>
          <div>
            <small>{t("template")}</small>
            <b>{t(store.invoiceSettings?.template || "modern")}</b>
          </div>
        </div>
      </section>
    </>
  );
}
