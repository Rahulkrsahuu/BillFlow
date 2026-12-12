import { isRTL } from "../i18n/languages.mjs";
import {
  money,
  invoiceDate,
  resolveLogo,
  brandInk,
} from "../utils/invoice.mjs";
export default function IssuedInvoice({
  invoice: i,
  prefs: p,
  t,
  currentLogo,
  allowCurrentLogo = false,
}) {
  const b = i.business || {},
    c = i.customer || {},
    q = i.billing || {},
    logo = resolveLogo(b.logo, currentLogo, allowCurrentLogo),
    m = (v) => money(v, p.language),
    regular = q.registrationType === "regular",
    narrow = p.paperSize !== "A4" || p.template === "thermal";
  const totals = [
    ["invSubtotal", q.subtotalPaise],
    ["invDiscount", -(q.discountPaise || 0)],
    ["invTaxable", q.taxablePaise],
    ["CGST", q.cgstPaise],
    ["SGST", q.sgstPaise],
    ["UTGST", q.utgstPaise],
    ["IGST", q.igstPaise],
    ["invRound", q.roundOffPaise],
  ].filter(
    ([k, v]) =>
      v !== undefined && (v !== 0 || ["invSubtotal", "invTaxable"].includes(k)),
  );
  return (
    <article
      id="bf-issued-print"
      className={`issued-invoice issued-${p.template} paper-${p.paperSize} ${narrow ? "issued-narrow" : ""}`}
      style={{
        "--issued-brand": p.brandColor,
        "--issued-ink": brandInk(p.brandColor),
      }}
      lang={p.language}
      dir={isRTL(p.language) ? "rtl" : "ltr"}
    >
      <header className="issued-head">
        <div>
          {p.showLogo && logo && (
            <span className="issued-logo-box">
              <img src={logo} alt={b.name || t("logo")} loading="eager" />
            </span>
          )}
          <h2>{b.name}</h2>
          <p>{b.address}</p>
          <p>{b.state}</p>
          <p>{[b.phone, b.email].filter(Boolean).join(" · ")}</p>
          {b.website && <p>{b.website}</p>}
          {b.taxSettings?.gstin && <p>GSTIN: {b.taxSettings.gstin}</p>}
        </div>
        <div className="issued-meta">
          <h3>{t(i.documentType)}</h3>
          <strong>{i.number}</strong>
          <p>{invoiceDate(i.issuedAt, p.language)}</p>
          <small>{t("invRecorded")}</small>
        </div>
      </header>
      <div className="issued-buyer">
        <strong>{t("invBuyer")}</strong>
        <p>{c.name || t("invWalkin")}</p>
        {c.address && <p>{c.address}</p>}
        {c.phone && <p>{c.phone}</p>}
        {c.gstin && <p>GSTIN: {c.gstin}</p>}
        {regular && q.placeOfSupply && (
          <p>
            {t("invPlace")}: {q.placeOfSupply}
          </p>
        )}
      </div>
      <table className="issued-lines">
        <thead>
          <tr>
            <th>{t("invItem")}</th>
            {!narrow && <th>{t("invQty")}</th>}
            {!narrow && <th>{t("invRate")}</th>}
            <th>{t("invLineTotal")}</th>
          </tr>
        </thead>
        <tbody>
          {q.lines?.map((l, k) => (
            <tr key={k}>
              <td>
                <strong>{l.name}</strong>
                {l.hsn && <small>HSN: {l.hsn}</small>}
                {narrow && (
                  <small>
                    {l.quantityMilli / 1000} {l.unit} × {m(l.sellingPricePaise)}
                  </small>
                )}
                {regular && (
                  <small>
                    GST {l.taxRateBp / 100}% · {m(l.taxPaise)}
                    {l.cgstPaise > 0 ? ` · CGST ${m(l.cgstPaise)}` : ""}
                    {l.sgstPaise > 0 ? ` · SGST ${m(l.sgstPaise)}` : ""}
                    {l.utgstPaise > 0 ? ` · UTGST ${m(l.utgstPaise)}` : ""}
                    {l.igstPaise > 0 ? ` · IGST ${m(l.igstPaise)}` : ""}
                  </small>
                )}
                {(l.lineDiscountPaise || l.billDiscountPaise) > 0 && (
                  <small>
                    {t("invDiscount")}:{" "}
                    {m((l.lineDiscountPaise || 0) + (l.billDiscountPaise || 0))}
                  </small>
                )}
                {regular && (
                  <small>
                    {t("invTaxable")}: {m(l.taxablePaise)}
                  </small>
                )}
              </td>
              {!narrow && (
                <td>
                  {l.quantityMilli / 1000} {l.unit}
                </td>
              )}
              {!narrow && <td>{m(l.sellingPricePaise)}</td>}
              <td>{m(l.totalPaise)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="issued-totals">
        {totals.map(([k, v]) => (
          <div key={k}>
            <span>{t(k)}</span>
            <b>{m(v)}</b>
          </div>
        ))}
        <div className="issued-grand">
          <strong>{t("invTotal")}</strong>
          <strong>{m(q.totalPaise)}</strong>
        </div>
      </div>
      {i.creditPaise > 0 && (
        <div className="issued-totals">
          <div>
            <span>{t("custPaidAtSale")}</span>
            <b>{m(q.totalPaise - i.creditPaise)}</b>
          </div>
          <div>
            <span>{t("custDueAtSale")}</span>
            <b>{m(i.creditPaise)}</b>
          </div>
          <small>{t("custHistorical")}</small>
        </div>
      )}
      {p.showPaymentDetails && (
        <section className="issued-payments">
          <h4>{t("invPayments")}</h4>
          {i.payments?.map((r) => (
            <div key={r.method}>
              <p>
                <b>{t(r.method)}</b> · {m(r.amountPaise)}
              </p>
              {r.method === "cash" && (
                <small>
                  {t("invTendered")}: {m(r.tenderedPaise)} · {t("invChange")}:{" "}
                  {m(r.changePaise)}
                </small>
              )}
              {r.reference && <small>{r.reference}</small>}
            </div>
          ))}
        </section>
      )}
      {(p.terms || p.footer) && (
        <footer className="issued-footer">
          {p.terms && (
            <div>
              <strong>{t("invTerms")}</strong>
              <p>{p.terms}</p>
            </div>
          )}
          {p.footer && <p>{p.footer}</p>}
        </footer>
      )}
    </article>
  );
}
