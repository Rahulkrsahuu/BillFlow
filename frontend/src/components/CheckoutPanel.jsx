import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Calculator, CheckCircle2, Receipt } from "lucide-react";
import api from "../services/api";
import "../i18n/billingTranslations";
import "../billing.css";
import CustomerPicker from "./CustomerPicker";
import { toPaise as creditMoney } from "../utils/customer.mjs";
const toPaise = (v) => {
  const s = String(v ?? "").trim() || "0";
  if (!/^\d+(?:\.\d{1,2})?$/.test(s)) throw Error("billInvalidMoney");
  const [a, b = ""] = s.split(".");
  const n = Number(a) * 100 + Number(b.padEnd(2, "0"));
  if (!Number.isSafeInteger(n) || n > 1e12) throw Error("billInvalidMoney");
  return n;
};
const moneyInput = (p) => (p / 100).toFixed(2);
export default function CheckoutPanel({ cart, store, busy, onComplete }) {
  const { t, i18n } = useTranslation();
  const [discount, setDiscount] = useState(""),
    [lineDiscounts, setLineDiscounts] = useState({}),
    [place, setPlace] = useState(store.taxSettings?.gstin?.slice(0, 2) || ""),
    [buyer, setBuyer] = useState({
      name: "",
      phone: "",
      address: "",
      gstin: "",
    }),
    [quote, setQuote] = useState(null),
    [methods, setMethods] = useState([]),
    [pay, setPay] = useState({}),
    [cash, setCash] = useState(""),
    [working, setWorking] = useState(false),
    [error, setError] = useState(""),
    [sale, setSale] = useState(null),
    [recent, setRecent] = useState([]),
    [pending, setPending] = useState(null);
  const [linked, setLinked] = useState(null),
    [credit, setCredit] = useState("");
  const lock = useRef(false);
  const storeKey = `billflow-checkout-${store._id}`;
  const currentRevision = useRef(cart?.revision);
  currentRevision.current = cart?.revision;
  const fmt = new Intl.NumberFormat(
    i18n.language === "hi-Latn" ? "en-IN" : i18n.language,
    { style: "currency", currency: "INR" },
  );
  const money = (p) => fmt.format(p / 100);
  const regular = store.taxSettings?.registrationType === "regular";
  const loadRecent = () =>
    api
      .get("/billing/recent")
      .then(({ data }) => setRecent(data.invoices))
      .catch(() => {});
  useEffect(() => {
    loadRecent();
    try {
      const p = JSON.parse(sessionStorage.getItem(storeKey) || "null");
      if (p && p.checkoutId) setPending(p);
    } catch {}
  }, [storeKey]);
  useEffect(() => {
    setQuote(null);
    setLineDiscounts((old) =>
      Object.fromEntries(
        Object.entries(old).filter(([id]) =>
          cart?.lines.some((l) => l.productId === id),
        ),
      ),
    );
  }, [cart?.id, cart?.revision]);
  const invalidate = () => {
    setQuote(null);
    setError("");
  };
  function input() {
    return {
      revision: cart.revision,
      placeOfSupply:
        place || (regular ? store.taxSettings.gstin?.slice(0, 2) || "" : ""),
      billDiscountPaise: toPaise(discount),
      lineDiscounts: Object.fromEntries(
        cart.lines.map((l) => [
          l.productId,
          toPaise(lineDiscounts[l.productId]),
        ]),
      ),
    };
  }
  async function calculate() {
    if (lock.current || !cart?.lines.length || pending) return;
    lock.current = true;
    setWorking(true);
    setError("");
    setQuote(null);
    try {
      const payload = input();
      const { data } = await api.post("/billing/quote", payload);
      if (currentRevision.current !== payload.revision)
        throw Error("billChanged");
      setQuote({ data: data.billing, input: payload });
      setMethods(data.paymentMethods);
      setPay(
        data.paymentMethods.length
          ? { [data.paymentMethods[0]]: moneyInput(data.billing.totalPaise) }
          : {},
      );
      setCash(
        data.paymentMethods[0] === "cash"
          ? moneyInput(data.billing.totalPaise)
          : "",
      );
    } catch (e) {
      setError(e.response?.data?.message || e.message || "authError");
    } finally {
      lock.current = false;
      setWorking(false);
    }
  }
  async function submit(payload) {
    if (lock.current) return;
    lock.current = true;
    setWorking(true);
    setError("");
    setPending(payload);
    try {
      sessionStorage.setItem(storeKey, JSON.stringify(payload));
    } catch {}
    try {
      const { data } = await api.post("/billing/checkout", payload);
      setSale(data.invoice);
      setPending(null);
      try {
        sessionStorage.removeItem(storeKey);
      } catch {}
      setQuote(null);
      setDiscount("");
      setLineDiscounts({});
      setBuyer({ name: "", phone: "", address: "", gstin: "" });
      setLinked(null);
      setCredit("");
      setPay({});
      setCash("");
      onComplete();
      loadRecent();
    } catch (e) {
      const status = e.response?.status;
      setError(e.response?.data?.message || "billUncertain");
      if (
        (e.response?.data?.success === false &&
          [400, 404, 409].includes(status)) ||
        (status === 503 &&
          e.response?.data?.success === false &&
          e.response?.data?.message?.startsWith("Checkout requires MongoDB"))
      ) {
        // Server responded with a known failure. A 409 can mean another device already checked out.
        setPending(null);
        try {
          sessionStorage.removeItem(storeKey);
        } catch {}
        setQuote(null);
        onComplete();
        loadRecent();
      }
    } finally {
      lock.current = false;
      setWorking(false);
    }
  }
  function start() {
    if (!quote || pending || quote.data.revision !== cart?.revision) return;
    try {
      const list = methods
        .map((method) => ({
          method,
          amountPaise: toPaise(pay[method]),
          ...(method === "cash"
            ? { tenderedPaise: toPaise(cash || pay.cash) }
            : {}),
        }))
        .filter((p) => p.amountPaise > 0);
      const creditPaise = creditMoney(credit || "0");
      if (creditPaise && !linked) throw Error("custRequired");
      if (
        list.reduce((s, p) => s + p.amountPaise, 0) + creditPaise !==
        quote.data.totalPaise
      )
        throw Error("billMismatch");
      if (
        list.some((p) => p.method === "cash" && p.tenderedPaise < p.amountPaise)
      )
        throw Error("billCashShort");
      if (!window.confirm(t("billConfirm"))) return;
      void submit({
        ...quote.input,
        quoteToken: quote.data.quoteToken,
        checkoutId: crypto.randomUUID(),
        customer: buyer,
        customerId: linked?.id || null,
        creditPaise,
        payments: list,
      });
    } catch (e) {
      setError(e.message);
    }
  }
  let change = null,
    paid = null,
    creditPaise = null;
  try {
    creditPaise = creditMoney(credit || "0");
    paid = methods.reduce((s, m) => s + toPaise(pay[m]), 0);
    if (toPaise(pay.cash) > 0)
      change = toPaise(cash || pay.cash) - toPaise(pay.cash);
  } catch {}
  const disabled = working || busy || !!pending;
  const q = quote?.data;
  return (
    <div className="bf-checkout">
      <h2>
        <Calculator size={20} />
        {t("billCheckout")}
      </h2>
      {sale && (
        <div role="status" className="bf-sale-success">
          <CheckCircle2 size={22} />
          <div>
            <strong>
              {t("billSaved")} · {sale.number}
            </strong>
            <p>{money(sale.totalPaise)}</p>
            <Link className="bf-link" to={`/invoices/${sale.id}`}>
              {t("invOpen")}
            </Link>
          </div>
        </div>
      )}
      {error && (
        <p className="bf-error" role="alert">
          {t(error)}
        </p>
      )}
      {pending && (
        <div className="bf-checkout-notice">
          <p>{t("billUncertain")}</p>
          <button
            className="bf-button"
            disabled={working}
            onClick={() => submit(pending)}
          >
            {t("billRetry")}
          </button>
        </div>
      )}
      {!!cart?.lines.length && (
        <>
          <div className="bf-checkout-fields">
            <label className="bf-label">
              {t("billDiscount")} (₹)
              <input
                className="bf-input"
                inputMode="decimal"
                value={discount}
                disabled={disabled}
                onChange={(e) => {
                  setDiscount(e.target.value);
                  invalidate();
                }}
              />
            </label>
            {regular && (
              <label className="bf-label">
                {t("billPlace")}
                <input
                  className="bf-input"
                  inputMode="numeric"
                  maxLength={2}
                  value={place}
                  disabled={disabled}
                  onChange={(e) => {
                    setPlace(e.target.value.replace(/\D/g, ""));
                    invalidate();
                  }}
                />
              </label>
            )}
          </div>
          <details>
            <summary>{t("billItemDiscount")}</summary>
            {cart.lines.map((l) => (
              <label className="bf-label" key={l.productId}>
                {l.name} (₹)
                <input
                  className="bf-input"
                  inputMode="decimal"
                  value={lineDiscounts[l.productId] || ""}
                  disabled={disabled}
                  onChange={(e) => {
                    setLineDiscounts((x) => ({
                      ...x,
                      [l.productId]: e.target.value,
                    }));
                    invalidate();
                  }}
                />
              </label>
            ))}
          </details>
          <details open={linked ? true : undefined}>
            <summary>{t("billCustomer")}</summary>
            <CustomerPicker
              selected={linked}
              onSelect={(c) => {
                setLinked(c);
                setCredit("");
                if (c)
                  setBuyer({
                    name: c.name,
                    phone: c.phone,
                    address: c.address,
                    gstin: c.gstin,
                  });
                else setBuyer({ name: "", phone: "", address: "", gstin: "" });
              }}
              disabled={disabled}
            />
            <div className="bf-checkout-fields">
              {["name", "phone", "gstin", "address"].map((k) => (
                <label className="bf-label" key={k}>
                  {t("billBuyer" + k)}
                  <input
                    className="bf-input"
                    value={buyer[k]}
                    maxLength={
                      k === "gstin"
                        ? 15
                        : k === "phone"
                          ? 25
                          : k === "address"
                            ? 500
                            : 120
                    }
                    disabled={disabled || !!linked}
                    onChange={(e) =>
                      setBuyer((x) => ({ ...x, [k]: e.target.value }))
                    }
                  />
                </label>
              ))}
            </div>
          </details>
          <button
            className="bf-pos-outline"
            disabled={disabled}
            onClick={calculate}
          >
            <Calculator size={16} />
            {t("billCalculate")}
          </button>
          {q && (
            <>
              <div className="bf-checkout-summary">
                {[
                  ["billGross", q.subtotalPaise],
                  ["billDiscount", -q.discountPaise],
                  ["billTaxable", q.taxablePaise],
                  ["billCGST", q.cgstPaise],
                  ["billSGST", q.sgstPaise],
                  ["billUTGST", q.utgstPaise],
                  ["billIGST", q.igstPaise],
                  ["billRound", q.roundOffPaise],
                ]
                  .filter(
                    ([k, v]) =>
                      v !== 0 || ["billGross", "billTaxable"].includes(k),
                  )
                  .map(([k, v]) => (
                    <div key={k}>
                      <span>{t(k)}</span>
                      <strong>{money(v)}</strong>
                    </div>
                  ))}
                <div className="bf-pos-total">
                  <span>{t("billTotal")}</span>
                  <strong>{money(q.totalPaise)}</strong>
                </div>
              </div>
              <h3>{t("billPayment")}</h3>
              {linked && (
                <div className="bf-credit-box">
                  <label className="bf-label">
                    {t("custCredit")} (₹)
                    <input
                      className="bf-input"
                      inputMode="decimal"
                      disabled={disabled}
                      value={credit}
                      onChange={(e) => setCredit(e.target.value)}
                    />
                  </label>
                  <button
                    className="bf-outline"
                    disabled={disabled}
                    onClick={() => {
                      setCredit(moneyInput(q.totalPaise));
                      setPay({});
                      setCash("");
                    }}
                  >
                    {t("custFullCredit")}
                  </button>
                  <p className="bf-muted">{t("custCreditHelp")}</p>
                </div>
              )}
              <p className="bf-muted">{t("billPaymentNote")}</p>
              {methods.map((m) => (
                <label className="bf-label" key={m}>
                  {t("billMethod" + m)} (₹)
                  <input
                    className="bf-input"
                    inputMode="decimal"
                    disabled={disabled}
                    value={pay[m] ?? ""}
                    onChange={(e) =>
                      setPay((x) => ({ ...x, [m]: e.target.value }))
                    }
                  />
                </label>
              ))}
              {methods.includes("cash") && (
                <label className="bf-label">
                  {t("billCashReceived")} (₹)
                  <input
                    className="bf-input"
                    inputMode="decimal"
                    value={cash}
                    disabled={disabled}
                    onChange={(e) => setCash(e.target.value)}
                  />
                </label>
              )}
              {paid !== null && (
                <div className="bf-checkout-summary">
                  <div>
                    <span>{t("billPaid")}</span>
                    <strong>{money(paid)}</strong>
                  </div>
                  {change !== null && (
                    <div>
                      <span>{t("billChange")}</span>
                      <strong>{money(change)}</strong>
                    </div>
                  )}
                </div>
              )}
              <button
                className="bf-button"
                disabled={
                  disabled ||
                  paid === null ||
                  creditPaise === null ||
                  paid + creditPaise !== q.totalPaise ||
                  (creditPaise > 0 && !linked) ||
                  (change !== null && change < 0)
                }
                onClick={start}
              >
                <Receipt size={20} />
                {t("billFinish")} · {money(q.totalPaise)}
              </button>
            </>
          )}
        </>
      )}
      {!!recent.length && (
        <details>
          <summary>{t("billRecent")}</summary>
          {recent.map((s) => (
            <div className="bf-checkout-recent" key={s.id}>
              <span>
                <Link className="bf-link" to={`/invoices/${s.id}`}>
                  {s.number}
                </Link>
                <small>{new Date(s.issuedAt).toLocaleString()}</small>
              </span>
              <b>{money(s.totalPaise)}</b>
            </div>
          ))}
        </details>
      )}
    </div>
  );
}
