import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Download, RefreshCw, Wallet, Receipt, Package } from "lucide-react";
import api from "../services/api";
import { money } from "../utils/invoice.mjs";
import { dates, reportCSV } from "../utils/reports.mjs";
const metrics = [
  ["repSales", "salesPaise"],
  ["repNet", "netPaise"],
  ["repPaid", "paidPaise"],
  ["repCredit", "creditPaise"],
  ["repRepaid", "repaidPaise"],
  ["repCollections", "collectionsPaise"],
  ["repTax", "taxPaise"],
  ["repDiscount", "discountPaise"],
];
export default function Reports() {
  const { t, i18n } = useTranslation();
  const m = (v) => money(v, i18n.language);
  const [draft, setDraft] = useState(() => dates("month")),
    [period, setPeriod] = useState(() => dates("month")),
    [version, refresh] = useState(0),
    [data, setData] = useState(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(true);
  useEffect(() => {
    let live = true;
    const ctl = new AbortController();
    setBusy(true);
    setData(null);
    setError("");
    api
      .get("/billing/reports", { params: period, signal: ctl.signal })
      .then((r) => {
        if (live) setData(r.data.report);
      })
      .catch((e) => {
        if (live) setError(e.response?.data?.message || t("repError"));
      })
      .finally(() => {
        if (live) setBusy(false);
      });
    return () => {
      live = false;
      ctl.abort();
    };
  }, [period, version, t]);
  function preset(p) {
    const d = dates(p);
    setDraft(d);
    setPeriod(d);
  }
  function exportCSV() {
    if (!data) return;
    const u = URL.createObjectURL(
      new Blob([reportCSV(data)], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = u;
    a.download = `billflow-report-${data.from}-${data.to}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  }
  const b = data?.totals;
  const max = Math.max(1, ...(data?.daily || []).map((x) => x.salesPaise));
  const dayLabel = (v) =>
    new Intl.DateTimeFormat(i18n.language === "hi" ? "hi-IN" : "en-IN", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }).format(new Date(v + "T00:00:00Z"));
  return (
    <div className="rep-page">
      <div className="bf-heading">
        <div>
          <h1>{t("repTitle")}</h1>
          <p className="bf-muted">{t("repIntro")}</p>
        </div>
        <button
          className="bf-outline"
          disabled={!data || busy}
          onClick={exportCSV}
        >
          <Download size={17} />
          {t("repExport")}
        </button>
      </div>
      <section className="bf-panel rep-filters">
        <div className="rep-actions">
          {[
            ["today", "repToday"],
            ["week", "repWeek"],
            ["month", "repMonth"],
            ["year", "repYear"],
          ].map(([p, k]) => (
            <button key={p} className="bf-outline" onClick={() => preset(p)}>
              {t(k)}
            </button>
          ))}
          <button className="bf-outline" onClick={() => refresh((v) => v + 1)}>
            <RefreshCw size={16} />
            {t("repRefresh")}
          </button>
        </div>
        <form
          className="rep-date"
          onSubmit={(e) => {
            e.preventDefault();
            setPeriod({ ...draft });
          }}
        >
          <label className="bf-field">
            {t("repFrom")}
            <input
              type="date"
              required
              value={draft.from}
              max={draft.to}
              onChange={(e) =>
                setDraft((d) => ({ ...d, from: e.target.value }))
              }
            />
          </label>
          <label className="bf-field">
            {t("repTo")}
            <input
              type="date"
              required
              value={draft.to}
              min={draft.from}
              onChange={(e) => setDraft((d) => ({ ...d, to: e.target.value }))}
            />
          </label>
          <button className="bf-action" type="submit">
            {t("repApply")}
          </button>
        </form>
        <small className="bf-muted">{t("repTimezone")}</small>
      </section>
      {busy && (
        <p role="status" className="bf-info">
          {t("repLoading")}
        </p>
      )}
      {error && (
        <p role="alert" className="bf-error">
          {error}
        </p>
      )}
      {data && (
        <>
          <div className="rep-stats">
            <article className="bf-panel rep-kpi">
              <Receipt size={20} />
              <small>{t("repOrders")}</small>
              <strong>{b.orders}</strong>
            </article>
            {metrics.map(([k, v]) => (
              <article className="bf-panel rep-kpi" key={v}>
                <Wallet size={20} />
                <small>{t(k)}</small>
                <strong>{m(b[v])}</strong>
              </article>
            ))}
          </div>
          <section className="bf-panel">
            <h2>{t("repProfit")}</h2>
            <div className="rep-profit">
              <strong>
                {b.knownGrossProfitPaise === null
                  ? "—"
                  : m(b.knownGrossProfitPaise)}
              </strong>
              <span className="bf-muted">
                {t("repCoverage")}: {b.knownLines}/
                {b.knownLines + b.unknownLines}
              </span>
            </div>
            <p className="bf-muted">{t("repProfitNote")}</p>
          </section>
          <section className="bf-panel">
            <h2>{t("repTrend")}</h2>
            <div className="rep-chart" role="group" aria-label={t("repTrend")}>
              {data.daily.map((d) => (
                <div
                  key={d.date}
                  className="rep-bar-col"
                  title={`${d.date}: ${m(d.salesPaise)}`}
                >
                  <div className="rep-bar-track">
                    <div
                      className="rep-bar"
                      style={{ height: `${(d.salesPaise / max) * 100}%` }}
                    />
                  </div>
                  <small>{dayLabel(d.date)}</small>
                  <span>{m(d.salesPaise)}</span>
                </div>
              ))}
            </div>
          </section>
          <div className="rep-two">
            <section className="bf-panel">
              <h2>{t("repPayments")}</h2>
              {Object.keys(data.payment).map((k) => (
                <div className="rep-payment" key={k}>
                  <div>
                    <b>{t(k)}</b>
                    <span>{m(data.payment[k])}</span>
                  </div>
                  <div className="rep-meter">
                    <i
                      style={{
                        width: `${b.paidPaise ? (100 * data.payment[k]) / b.paidPaise : 0}%`,
                      }}
                    />
                  </div>
                  <small>
                    {t("repRepaid")}: {m(data.repayments[k])}
                  </small>
                </div>
              ))}
            </section>
            <section className="bf-panel">
              <h2>{t("repCurrentDue")}</h2>
              <dl className="rep-facts">
                <dt>{t("custCount")}</dt>
                <dd>{data.customers.count}</dd>
                <dt>{t("custDebtors")}</dt>
                <dd>{data.customers.withDues}</dd>
                <dt>{t("custBalance")}</dt>
                <dd>{m(data.customers.outstandingPaise)}</dd>
              </dl>
              <p className="bf-muted">{t("repCurrentNote")}</p>
            </section>
          </div>
          <section className="bf-panel">
            <h2>{t("repTop")}</h2>
            <div className="rep-table">
              <table>
                <thead>
                  <tr>
                    {["repProduct", "repQty", "repNet"].map((k) => (
                      <th key={k}>{t(k)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.products.map((p) => (
                    <tr key={p.productId + "|" + p.unit}>
                      <td>{p.name}</td>
                      <td>
                        {p.quantityMilli / 1000} {p.unit}
                      </td>
                      <td>{m(p.netPaise)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!data.products.length && (
              <p className="bf-muted">{t("repEmpty")}</p>
            )}
          </section>
          <section className="bf-panel">
            <h2>{t("repGST")}</h2>
            <dl className="rep-facts">
              {["cgstPaise", "sgstPaise", "utgstPaise", "igstPaise"].map(
                (k) => (
                  <div className="rep-fact" key={k}>
                    <dt>{k.replace("Paise", "").toUpperCase()}</dt>
                    <dd>{m(b[k])}</dd>
                  </div>
                ),
              )}
            </dl>
            <div className="rep-table">
              <table>
                <thead>
                  <tr>
                    {[
                      "HSN",
                      "repRate",
                      "repPlace",
                      "repNet",
                      "repTax",
                      "CGST",
                      "SGST",
                      "UTGST",
                      "IGST",
                    ].map((k) => (
                      <th key={k}>{t(k)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.gst.map((g) => (
                    <tr
                      key={JSON.stringify([g.hsn, g.rateBp, g.placeOfSupply])}
                    >
                      <td>{g.hsn || "—"}</td>
                      <td>{g.rateBp / 100}%</td>
                      <td>{g.placeOfSupply || "—"}</td>
                      {[
                        "netPaise",
                        "taxPaise",
                        "cgstPaise",
                        "sgstPaise",
                        "utgstPaise",
                        "igstPaise",
                      ].map((k) => (
                        <td key={k}>{m(g[k])}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="bf-muted">{t("repGSTNote")}</p>
          </section>
          <section className="bf-panel">
            <h2>
              <Package size={18} /> {t("repInventory")}
            </h2>
            <dl className="rep-facts">
              {[
                ["repActive", "activeProducts"],
                ["repLow", "lowStock"],
                ["repOut", "outOfStock"],
                ["repCostValue", "costValuePaise"],
                ["repRetailValue", "retailValuePaise"],
              ].map(([k, v]) => (
                <div className="rep-fact" key={k}>
                  <dt>{t(k)}</dt>
                  <dd>
                    {v.endsWith("Paise")
                      ? m(data.inventory[v])
                      : data.inventory[v]}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="bf-muted">{t("repCurrentNote")}</p>
          </section>
        </>
      )}
    </div>
  );
}
