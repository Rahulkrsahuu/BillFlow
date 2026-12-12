import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Printer, Share2, ArrowLeft, Receipt, Search } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../providers/AuthProvider";
import IssuedInvoice from "../components/IssuedInvoice";
import { languageName } from "../i18n/languages.mjs";
import {
  templates,
  papers,
  languages,
  preferences,
  money,
  invoiceDate,
  shareText,
  safeLogo,
  defaultFooter,
  displayFooter,
} from "../utils/invoice.mjs";
const blank = { search: "", from: "", to: "", type: "" };
export function InvoiceHistory() {
  const { t, i18n } = useTranslation();
  const [form, setForm] = useState(blank),
    [query, setQuery] = useState(blank),
    [page, setPage] = useState(1),
    [data, setData] = useState(null),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0),
    [loading, setLoading] = useState(true);
  useEffect(() => {
    let live = true;
    setLoading(true);
    setError("");
    api
      .get("/billing/invoices", { params: { ...query, page } })
      .then(({ data }) => {
        if (live) setData(data);
      })
      .catch(() => {
        if (live) {
          setData(null);
          setError("invFailed");
        }
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [query, page, retry]);
  const apply = (e) => {
    e.preventDefault();
    setPage(1);
    setQuery({ ...form });
  };
  const reset = () => {
    setForm({ ...blank });
    setQuery({ ...blank });
    setPage(1);
  };
  const totalPages = Math.max(1, Math.ceil((data?.total || 0) / 20));
  return (
    <section className="invoice-history">
      <header className="bf-heading">
        <div>
          <h1>{t("invHistory")}</h1>
          <p className="bf-muted">{t("invIntro")}</p>
        </div>
        <Link className="bf-outline" to="/pos">
          <Receipt size={17} />
          {t("billing")}
        </Link>
      </header>
      <form className="bf-panel invoice-filters" onSubmit={apply}>
        <label className="bf-field invoice-search">
          {t("invSearch")}
          <input
            value={form.search}
            maxLength={100}
            onChange={(e) => setForm((x) => ({ ...x, search: e.target.value }))}
          />
        </label>
        {["from", "to"].map((k) => (
          <label className="bf-field" key={k}>
            {t(k === "from" ? "invFrom" : "invTo")}
            <input
              type="date"
              value={form[k]}
              onChange={(e) => setForm((x) => ({ ...x, [k]: e.target.value }))}
            />
          </label>
        ))}
        <label className="bf-field">
          {t("invType")}
          <select
            value={form.type}
            onChange={(e) => setForm((x) => ({ ...x, type: e.target.value }))}
          >
            <option value="">{t("invAll")}</option>
            {["tax-invoice", "bill-of-supply", "receipt"].map((v) => (
              <option value={v} key={v}>
                {t(v)}
              </option>
            ))}
          </select>
        </label>
        <div className="invoice-actions">
          <button className="bf-action" type="submit">
            <Search size={16} />
            {t("invApply")}
          </button>
          <button type="button" className="bf-outline" onClick={reset}>
            {t("invReset")}
          </button>
        </div>
      </form>
      {loading ? (
        <p role="status" className="bf-muted">
          {t("invLoading")}
        </p>
      ) : error ? (
        <div role="alert" className="bf-error">
          {t(error)}{" "}
          <button className="bf-outline" onClick={() => setRetry((x) => x + 1)}>
            {t("retry")}
          </button>
        </div>
      ) : (
        <div className="bf-panel invoice-list">
          <div className="invoice-table-wrap">
            <table>
              <thead>
                <tr>
                  {[
                    "invNumber",
                    "invDate",
                    "invCustomer",
                    "invType",
                    "invTotal",
                  ].map((k) => (
                    <th key={k}>{t(k)}</th>
                  ))}
                  <th />
                </tr>
              </thead>
              <tbody>
                {data?.invoices.map((i) => (
                  <tr key={i.id}>
                    <td>
                      <strong>{i.number}</strong>
                    </td>
                    <td>{invoiceDate(i.issuedAt, i18n.language)}</td>
                    <td>{i.customerName || t("invWalkin")}</td>
                    <td>{t(i.documentType)}</td>
                    <td>
                      <b>{money(i.totalPaise, i18n.language)}</b>
                    </td>
                    <td>
                      <Link className="bf-outline" to={`/invoices/${i.id}`}>
                        {t("invOpen")}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!data?.invoices.length && (
            <p className="bf-muted">{t("invEmpty")}</p>
          )}
          <div className="invoice-pagination">
            <button
              className="bf-outline"
              disabled={page <= 1}
              onClick={() => setPage((x) => x - 1)}
            >
              {t("invPrevious")}
            </button>
            <span>
              {t("invPage")} {page} / {totalPages}
            </span>
            <button
              className="bf-outline"
              disabled={page >= totalPages}
              onClick={() => setPage((x) => x + 1)}
            >
              {t("invNext")}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
export function InvoiceDetail() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const { store } = useAuth();
  const [allowCurrent, setAllowCurrent] = useState(false),
    [logoProblem, setLogoProblem] = useState(false);
  const [invoice, setInvoice] = useState(null),
    [prefs, setPrefs] = useState(null),
    [error, setError] = useState(false),
    [retry, setRetry] = useState(0),
    [notice, setNotice] = useState(""),
    [manual, setManual] = useState("");
  useEffect(() => {
    let live = true;
    setInvoice(null);
    setPrefs(null);
    setError(false);
    setNotice("");
    setManual("");
    setAllowCurrent(false);
    setLogoProblem(false);
    api
      .get(`/billing/invoices/${encodeURIComponent(id)}`)
      .then(({ data }) => {
        if (live) {
          setInvoice(data.invoice);
          setPrefs(preferences(data.invoice.business?.invoiceSettings));
        }
      })
      .catch(() => {
        if (live) setError(true);
      });
    return () => {
      live = false;
    };
  }, [id, retry]);
  if (error)
    return (
      <section>
        <Link className="bf-link" to="/invoices">
          {t("invBack")}
        </Link>
        <p role="alert" className="bf-error">
          {t("invFailed")}
        </p>
        <button className="bf-outline" onClick={() => setRetry((x) => x + 1)}>
          {t("retry")}
        </button>
      </section>
    );
  if (!invoice || !prefs)
    return (
      <p role="status" className="bf-muted">
        {t("invLoading")}
      </p>
    );
  const tr = i18n.getFixedT(prefs.language);
  const snapshotLogo = safeLogo(invoice.business?.logo);
  const currentLogo = safeLogo(store?.logo);
  const share = async () => {
    const text = shareText(invoice, tr, prefs.language);
    setNotice("");
    setManual("");
    try {
      if (navigator.share) {
        await navigator.share({ title: invoice.number, text });
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setNotice("invCopied");
        return;
      }
    } catch (e) {
      if (e.name === "AbortError") return;
    }
    setManual(text);
    setNotice("invShareFailed");
  };
  const print = async () => {
    await document.fonts?.ready;
    const img = document.querySelector("#bf-issued-print img");
    if (img?.decode) {
      try {
        await img.decode();
      } catch {
        setLogoProblem(true);
        return;
      }
    }
    setLogoProblem(false);
    window.print();
  };
  return (
    <section className="invoice-detail">
      <div className="invoice-toolbar">
        <Link className="bf-link" to="/invoices">
          <ArrowLeft size={16} />
          {t("invBack")}
        </Link>
        <div className="bf-heading">
          <div>
            <h1>{invoice.number}</h1>
            <p className="bf-muted">{t("invPreviewNote")}</p>
          </div>
          <div className="invoice-actions">
            <button className="bf-outline" onClick={share}>
              <Share2 size={17} />
              {t("invShare")}
            </button>
            <button className="bf-action" onClick={print}>
              <Printer size={17} />
              {t("invPrint")}
            </button>
          </div>
        </div>
        <div className="bf-panel invoice-options">
          {[
            ["template", templates],
            ["paperSize", papers],
            ["language", languages],
          ].map(([key, options]) => (
            <label className="bf-field" key={key}>
              {t(key === "language" ? "invoiceLanguage" : key)}
              <select
                value={prefs[key]}
                onChange={(e) =>
                  setPrefs((x) => ({
                    ...x,
                    [key]: e.target.value,
                    ...(key === "language" &&
                    x.footer ===
                      displayFooter(
                        invoice.business?.invoiceSettings?.footer,
                        x.language,
                      )
                      ? {
                          footer: displayFooter(
                            invoice.business?.invoiceSettings?.footer,
                            e.target.value,
                          ),
                        }
                      : {}),
                  }))
                }
              >
                {options.map((v) => (
                  <option value={v} key={v}>
                    {key === "language"
                      ? languageName(v)
                      : key === "template"
                        ? t(v)
                        : v}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <button
            className="bf-outline"
            onClick={() => {
              setPrefs(preferences(invoice.business?.invoiceSettings));
              setAllowCurrent(false);
              setLogoProblem(false);
            }}
          >
            {t("invOriginal")}
          </button>
        </div>
        <div className="bf-panel bf-invoice-brand-controls">
          <h2>{t("polishInvoiceBrand")}</h2>
          <p className="bf-language-notice">{t("languageNotice")}</p>
          <label className="bf-toggle">
            <span>{t("showLogo")}</span>
            <input
              type="checkbox"
              checked={prefs.showLogo}
              onChange={(e) => {
                setPrefs((x) => ({ ...x, showLogo: e.target.checked }));
                setLogoProblem(false);
              }}
            />
          </label>
          {prefs.showLogo && !snapshotLogo && (
            <div className="bf-brand-note">
              {currentLogo ? (
                <label className="bf-toggle">
                  <span>{t("polishCurrentLogo")}</span>
                  <input
                    type="checkbox"
                    checked={allowCurrent}
                    onChange={(e) => {
                      setAllowCurrent(e.target.checked);
                      setLogoProblem(false);
                    }}
                  />
                </label>
              ) : (
                <p>
                  {t("polishNoLogo")}{" "}
                  <Link className="bf-link" to="/settings">
                    {t("settings")}
                  </Link>
                </p>
              )}
            </div>
          )}
          <label className="bf-field">
            <span>{t("footer")}</span>
            <textarea
              rows={2}
              maxLength={300}
              value={prefs.footer}
              onChange={(e) =>
                setPrefs((x) => ({ ...x, footer: e.target.value }))
              }
            />
          </label>
          <div className="invoice-actions">
            <button
              type="button"
              className="bf-outline"
              onClick={() =>
                setPrefs((x) => ({
                  ...x,
                  footer: displayFooter(defaultFooter, x.language),
                }))
              }
            >
              {t("polishUseFooter")}
            </button>
            <button
              type="button"
              className="bf-outline"
              onClick={() => setPrefs((x) => ({ ...x, footer: "" }))}
            >
              {t("polishHideFooter")}
            </button>
          </div>
          <p className="bf-muted">{t("polishPreviewOnly")}</p>
          {logoProblem && (
            <p role="alert" className="bf-error">
              {t("polishLogoError")}
            </p>
          )}
        </div>
        {prefs.paperSize !== "A4" && (
          <p className="bf-muted">{t("invThermalNote")}</p>
        )}
        {notice && (
          <p role="status" className="bf-info">
            {t(notice)}
          </p>
        )}
        {manual && (
          <textarea
            aria-label={t("invShare")}
            readOnly
            value={manual}
            onFocus={(e) => e.target.select()}
          />
        )}
      </div>
      <div className="issued-stage">
        <IssuedInvoice
          invoice={invoice}
          prefs={prefs}
          t={tr}
          currentLogo={currentLogo}
          allowCurrentLogo={allowCurrent}
        />
      </div>
    </section>
  );
}
