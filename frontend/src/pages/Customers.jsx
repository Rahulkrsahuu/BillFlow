import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../providers/AuthProvider";
import api from "../services/api";
import { money, invoiceDate } from "../utils/invoice.mjs";
import { toPaise, reminder } from "../utils/customer.mjs";
const blank = { name: "", phone: "", address: "", gstin: "" };
export default function Customers() {
  const { t, i18n } = useTranslation(),
    { store } = useAuth();
  const m = (v) => money(v, i18n.language);
  const [search, setSearch] = useState(""),
    [query, setQuery] = useState(""),
    [due, setDue] = useState(false),
    [page, setPage] = useState(1),
    [data, setData] = useState(null),
    [selected, setSelected] = useState(null),
    [detail, setDetail] = useState(null),
    [ledger, setLedger] = useState(null),
    [sales, setSales] = useState(null),
    [lp, setLp] = useState(1),
    [sp, setSp] = useState(1),
    [version, refresh] = useState(0),
    [editing, setEditing] = useState(null),
    [form, setForm] = useState(blank),
    [amount, setAmount] = useState(""),
    [method, setMethod] = useState("cash"),
    [reference, setReference] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [draft, setDraft] = useState(""),
    [pending, setPending] = useState(null);
  const lock = useRef(false);
  const key = "billflow-repay-" + store._id;
  const fail = (e) =>
    setError(e?.response?.data?.message || e?.message || "custError");
  useEffect(() => {
    try {
      const p = JSON.parse(sessionStorage.getItem(key) || "null");
      if (p?.operationId && p.customerId) {
        setPending(p);
        setSelected(p.customerId);
      }
    } catch {}
  }, [key]);
  useEffect(() => {
    let live = true;
    setData(null);
    api
      .get("/billing/customers", {
        params: { q: query, due: due ? "1" : "0", page },
      })
      .then(({ data }) => {
        if (live) setData(data);
      })
      .catch((e) => {
        if (live) fail(e);
      });
    return () => {
      live = false;
    };
  }, [query, due, page, version]);
  useEffect(() => {
    let live = true;
    setDetail(null);
    setLedger(null);
    setSales(null);
    if (selected)
      Promise.all([
        api.get("/billing/customers/" + selected),
        api.get("/billing/customers/" + selected + "/ledger", {
          params: { page: lp },
        }),
        api.get("/billing/customers/" + selected + "/purchases", {
          params: { page: sp },
        }),
      ])
        .then(([a, b, c]) => {
          if (live) {
            setDetail(a.data.customer);
            setLedger(b.data);
            setSales(c.data);
          }
        })
        .catch((e) => {
          if (live) fail(e);
        });
    return () => {
      live = false;
    };
  }, [selected, lp, sp, version]);
  function select(id) {
    setSelected(id);
    setLp(1);
    setSp(1);
    setDraft("");
    setError("");
    setAmount("");
    setReference("");
  }
  async function save(e) {
    e.preventDefault();
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const { data } =
        editing === "new"
          ? await api.post("/billing/customers", form)
          : await api.patch("/billing/customers/" + editing, form);
      setEditing(null);
      select(data.customer.id);
      refresh((v) => v + 1);
    } catch (e) {
      fail(e);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function repay(p) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setPending(p);
    try {
      sessionStorage.setItem(key, JSON.stringify(p));
    } catch {}
    try {
      const { customerId, ...payload } = p;
      await api.post(
        "/billing/customers/" + customerId + "/repayments",
        payload,
      );
      setPending(null);
      try {
        sessionStorage.removeItem(key);
      } catch {}
      setAmount("");
      setReference("");
      setDraft("");
      refresh((v) => v + 1);
    } catch (e) {
      fail(e);
      if (
        [400, 404, 409].includes(e.response?.status) &&
        e.response?.data?.success === false
      ) {
        setPending(null);
        try {
          sessionStorage.removeItem(key);
        } catch {}
        refresh((v) => v + 1);
      }
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function startRepay(e) {
    e.preventDefault();
    if (!detail || pending || busy) return;
    try {
      const a = toPaise(amount);
      if (!a || a > detail.balancePaise) throw Error("custInvalidMoney");
      if (window.confirm(t("custConfirm")))
        repay({
          customerId: detail.id,
          operationId: crypto.randomUUID(),
          amountPaise: a,
          method: methods.includes(method) ? method : methods[0],
          reference,
        });
    } catch (e) {
      fail(e);
    }
  }
  const methods = ["cash", "upi", "card"].filter(
    (m) => store.paymentSettings?.[m] ?? m !== "card",
  );
  const pager = (p, total, set) => (
    <div className="cust-row">
      <button
        className="bf-outline"
        disabled={p <= 1}
        onClick={() => set(p - 1)}
      >
        {t("invPrevious")}
      </button>
      <small>
        {p} / {Math.max(1, Math.ceil(total / 20))}
      </small>
      <button
        className="bf-outline"
        disabled={p * 20 >= total}
        onClick={() => set(p + 1)}
      >
        {t("invNext")}
      </button>
    </div>
  );
  return (
    <section className="cust-page">
      <header className="bf-heading">
        <div>
          <h1>{t("custTitle")}</h1>
          <p className="bf-muted">{t("custIntro")}</p>
        </div>
        <button
          className="bf-action"
          disabled={busy}
          onClick={() => {
            setEditing("new");
            setForm(blank);
          }}
        >
          {t("custNew")}
        </button>
      </header>
      {error && (
        <p role="alert" className="bf-error">
          {t(error)}
        </p>
      )}
      {pending && (
        <div className="bf-panel">
          <p>{t("custPending")}</p>
          <button
            className="bf-action"
            disabled={busy}
            onClick={() => repay(pending)}
          >
            {t("billRetry")}
          </button>
        </div>
      )}
      <div className="cust-stats">
        {[
          ["custCount", data?.stats.count],
          ["custBalance", data ? m(data.stats.outstandingPaise) : null],
          ["custDebtors", data?.stats.debtors],
        ].map(([k, v]) => (
          <div className="bf-panel" key={k}>
            <small>{t(k)}</small>
            <h2>{v ?? "—"}</h2>
          </div>
        ))}
      </div>
      {editing && (
        <form className="bf-panel cust-form" onSubmit={save}>
          <h2>{t(editing === "new" ? "custNew" : "custEdit")}</h2>
          <div className="bf-fields">
            {["name", "phone", "address", "gstin"].map((k) => (
              <label className="bf-field" key={k}>
                {t("billBuyer" + k)}
                <input
                  required={["name", "phone"].includes(k)}
                  maxLength={
                    k === "address"
                      ? 500
                      : k === "gstin"
                        ? 15
                        : k === "phone"
                          ? 25
                          : 120
                  }
                  value={form[k]}
                  onChange={(e) =>
                    setForm((x) => ({ ...x, [k]: e.target.value }))
                  }
                />
              </label>
            ))}
          </div>
          <div className="cust-row">
            <button className="bf-action" disabled={busy}>
              {t("custSave")}
            </button>
            <button
              type="button"
              className="bf-outline"
              disabled={busy}
              onClick={() => setEditing(null)}
            >
              {t("custCancel")}
            </button>
          </div>
        </form>
      )}
      <div className="cust-layout">
        <div className="bf-panel cust-form">
          <form
            className="cust-form"
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setQuery(search);
            }}
          >
            <label className="bf-field">
              {t("custSearch")}
              <input
                maxLength={100}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <div className="cust-row">
              <label>
                <input
                  type="checkbox"
                  checked={due}
                  onChange={(e) => {
                    setDue(e.target.checked);
                    setPage(1);
                  }}
                />{" "}
                {t("custDueOnly")}
              </label>
              <button className="bf-outline">{t("custSearch")}</button>
            </div>
          </form>
          {!data ? (
            <p>{t("custLoading")}</p>
          ) : (
            <>
              {data.customers.map((c) => (
                <button
                  className={
                    "cust-person " + (selected === c.id ? "active" : "")
                  }
                  key={c.id}
                  disabled={!!pending}
                  onClick={() => select(c.id)}
                >
                  <span>
                    <b>{c.name}</b>
                    <small>{c.phone}</small>
                  </span>
                  <strong>{m(c.balancePaise)}</strong>
                </button>
              ))}
              {!data.customers.length && <p>{t("custEmpty")}</p>}
              {pager(page, data.total, setPage)}
            </>
          )}
        </div>
        <div className="cust-form">
          {!selected ? (
            <div className="bf-panel">{t("custSelect")}</div>
          ) : !detail ? (
            <div className="bf-panel">{t("custLoading")}</div>
          ) : (
            <>
              <div className="bf-panel cust-form">
                <div className="cust-row">
                  <div>
                    <h2>{detail.name}</h2>
                    <p className="bf-muted">{detail.phone}</p>
                  </div>
                  <button
                    className="bf-outline"
                    disabled={busy}
                    onClick={() => {
                      setEditing(detail.id);
                      setForm(
                        Object.fromEntries(
                          Object.keys(blank).map((k) => [k, detail[k] || ""]),
                        ),
                      );
                    }}
                  >
                    {t("custEdit")}
                  </button>
                </div>
                <div className="cust-stats">
                  {[
                    ["custBalance", m(detail.balancePaise)],
                    ["custPurchases", m(detail.purchasePaise)],
                    ["custRepaid", m(detail.repaidPaise)],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <small>{t(k)}</small>
                      <h3>{v}</h3>
                    </div>
                  ))}
                </div>
                {detail.balancePaise > 0 && (
                  <>
                    <form className="cust-form" onSubmit={startRepay}>
                      <h3>{t("custRepay")}</h3>
                      <div className="bf-fields">
                        <label className="bf-field">
                          {t("custAmount")} (₹)
                          <input
                            inputMode="decimal"
                            value={amount}
                            disabled={busy || !!pending}
                            onChange={(e) => setAmount(e.target.value)}
                          />
                        </label>
                        <label className="bf-field">
                          {t("billPayment")}
                          <select
                            value={
                              methods.includes(method)
                                ? method
                                : methods[0] || ""
                            }
                            onChange={(e) => setMethod(e.target.value)}
                            disabled={busy || !!pending}
                          >
                            {methods.map((v) => (
                              <option key={v} value={v}>
                                {t("billMethod" + v)}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="bf-field">
                          {t("custReference")}
                          <input
                            maxLength={100}
                            value={reference}
                            disabled={busy || !!pending}
                            onChange={(e) => setReference(e.target.value)}
                          />
                        </label>
                      </div>
                      <div className="cust-row">
                        <button
                          type="button"
                          className="bf-outline"
                          disabled={busy || !!pending}
                          onClick={() =>
                            setAmount((detail.balancePaise / 100).toFixed(2))
                          }
                        >
                          {t("custFull")}
                        </button>
                        <button
                          className="bf-action"
                          disabled={busy || !!pending || !methods.length}
                        >
                          {t("custRepay")}
                        </button>
                      </div>
                    </form>
                    <button
                      className="bf-outline"
                      onClick={() =>
                        setDraft(reminder(store.name, detail, m, t))
                      }
                    >
                      {t("custReminder")}
                    </button>
                    {draft && (
                      <>
                        <textarea
                          className="cust-draft"
                          readOnly
                          value={draft}
                        />
                        <a
                          className="bf-link"
                          target="_blank"
                          rel="noopener noreferrer"
                          href={
                            "https://wa.me/?text=" + encodeURIComponent(draft)
                          }
                        >
                          {t("custWhatsApp")}
                        </a>
                      </>
                    )}
                  </>
                )}
              </div>
              <div className="bf-panel cust-form">
                <h2>{t("custLedger")}</h2>
                {ledger?.entries.map((e) => (
                  <div className="cust-event" key={e.id}>
                    <div>
                      <b>{t(e.kind === "sale" ? "custSale" : "custRepay")}</b>
                      <small>
                        {invoiceDate(e.createdAt, i18n.language)}
                        {e.invoiceNumber ? " · " + e.invoiceNumber : ""}
                      </small>
                      {e.invoiceId && (
                        <Link
                          className="bf-link"
                          to={"/invoices/" + e.invoiceId}
                        >
                          {t("invOpen")}
                        </Link>
                      )}
                    </div>
                    <div>
                      <b>
                        {e.kind === "repayment" ? "−" : "+"}
                        {m(e.amountPaise)}
                      </b>
                      <small>
                        {t("custBalance")}: {m(e.balanceAfterPaise)}
                      </small>
                    </div>
                  </div>
                ))}
                {ledger?.entries.length === 0 && <p>{t("custEmpty")}</p>}
                {ledger && pager(lp, ledger.total, setLp)}
              </div>
              <div className="bf-panel cust-form">
                <h2>{t("custPurchases")}</h2>
                {sales?.invoices.map((i) => (
                  <div className="cust-event" key={i.id}>
                    <div>
                      <Link className="bf-link" to={"/invoices/" + i.id}>
                        {i.number}
                      </Link>
                      <small>{invoiceDate(i.issuedAt, i18n.language)}</small>
                    </div>
                    <div>
                      <b>{m(i.totalPaise)}</b>
                      <small>
                        {t("custDueAtSale")}: {m(i.creditPaise)}
                      </small>
                    </div>
                  </div>
                ))}
                {sales?.invoices.length === 0 && <p>{t("custEmpty")}</p>}
                {sales && pager(sp, sales.total, setSp)}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
