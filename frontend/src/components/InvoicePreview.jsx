import { isRTL } from "../i18n/languages.mjs";
import { displayFooter, safeLogo } from "../utils/invoice.mjs";
import { useTranslation } from "react-i18next";
export default function InvoicePreview({ store, config, mini = false }) {
  const { t, i18n } = useTranslation();
  const tr = i18n.getFixedT(config.language);
  const l = [
    "receipt",
    "tax-invoice",
    "bill-of-supply",
    "invItem",
    "invQty",
    "invLineTotal",
    "invTotal",
    "sampleProduct",
    "sampleService",
    "invPayments",
  ].map((k) => tr(k));
  const mode = store.taxSettings?.registrationType;
  const title =
    mode === "regular" ? l[1] : mode === "composition" ? l[2] : l[0];
  const color = /^#[0-9a-f]{6}$/i.test(config.brandColor)
    ? config.brandColor
    : "#4F46E5";
  const channels = [1, 3, 5]
    .map((i) => parseInt(color.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const lum =
    0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  const ink = lum > 0.179 ? "#111827" : "#ffffff";
  return (
    <div
      className={`bf-invoice ${config.template} ${mini ? "mini" : ""} ${config.paperSize === "58mm" ? "narrow" : ""}`}
      style={{ "--invoice-color": color, "--invoice-ink": ink }}
      lang={config.language}
      dir={isRTL(config.language) ? "rtl" : "ltr"}
    >
      <div className="bf-invoice-head">
        <div>
          {config.showLogo && safeLogo(store.logo) && (
            <span className="bf-preview-logo-box">
              <img alt="" src={safeLogo(store.logo)} />
            </span>
          )}
          <strong>{store.name}</strong>
          {!mini && <small>{store.address}</small>}
          {mode !== "none" && store.taxSettings?.gstin && (
            <small>GSTIN: {store.taxSettings.gstin}</small>
          )}
        </div>
        <div>
          <b>{title}</b>
          <small>{config.prefix}-001</small>
        </div>
      </div>
      {mode === "composition" && !mini && (
        <small>
          Composition taxable person, not eligible to collect tax on supplies.
        </small>
      )}
      <table>
        <thead>
          <tr>
            <th>{l[3]}</th>
            <th>{l[4]}</th>
            <th>{l[5]}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>{l[7]}</td>
            <td>2</td>
            <td>₹200.00</td>
          </tr>
          <tr>
            <td>{l[8]}</td>
            <td>1</td>
            <td>₹150.00</td>
          </tr>
        </tbody>
      </table>
      <div className="bf-invoice-total">
        <b>{l[6]}</b>
        <b>₹350.00</b>
      </div>
      {config.showPaymentDetails && !mini && (
        <div>
          <small>
            {l[9]}: {store.paymentSettings?.upiId || "—"}
          </small>
          {store.paymentSettings?.bankName && (
            <small>
              {store.paymentSettings.bankName} ·{" "}
              {store.paymentSettings.accountName} ·{" "}
              {store.paymentSettings.accountNumber} ·{" "}
              {store.paymentSettings.ifsc}
            </small>
          )}
        </div>
      )}
      {!mini && config.terms && <p>{config.terms}</p>}
      {displayFooter(config.footer, config.language) && (
        <p className="bf-invoice-footer">
          {displayFooter(config.footer, config.language)}
        </p>
      )}
      {!mini && <small className="bf-sample">{t("sampleOnly")}</small>}
    </div>
  );
}
