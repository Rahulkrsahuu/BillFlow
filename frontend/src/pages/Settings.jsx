import { useEffect, useState } from "react";
import {
  Building2,
  Percent,
  Receipt,
  Wallet,
  Palette,
  Save,
  RefreshCw,
  Upload,
  Check,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../providers/AuthProvider";
import Preferences from "../components/Preferences";
import { languageOptions } from "../i18n/languages.mjs";
import { defaultFooter, displayFooter } from "../utils/invoice.mjs";
import InvoicePreview from "../components/InvoicePreview";
const types = [
  "supermarket",
  "grocery",
  "pharmacy",
  "fashion",
  "electronics",
  "restaurant",
  "other",
];
const templates = [
  "minimal",
  "modern",
  "corporate",
  "thermal",
  "luxury",
  "digital",
];
const defaults = {
  profile: {
    name: "",
    businessType: "other",
    phone: "",
    address: "",
    email: "",
    website: "",
    state: "",
    logo: "",
  },
  tax: {
    registrationType: "none",
    gstin: "",
    pricingType: "inclusive",
    defaultRate: 0,
  },
  invoice: {
    prefix: "INV",
    template: "modern",
    brandColor: "#4F46E5",
    language: "en",
    footer: defaultFooter,
    terms: "",
    paperSize: "A4",
    roundOff: false,
    showLogo: true,
    showPaymentDetails: true,
  },
  payment: {
    cash: true,
    upi: true,
    card: false,
    credit: false,
    upiId: "",
    bankName: "",
    accountName: "",
    accountNumber: "",
    ifsc: "",
  },
};
function fromStore(store, section) {
  const s =
    section === "profile"
      ? store
      : store[
          {
            tax: "taxSettings",
            invoice: "invoiceSettings",
            payment: "paymentSettings",
          }[section]
        ] || {};
  return Object.fromEntries(
    Object.entries(defaults[section] || {}).map(([k, v]) => [k, s[k] ?? v]),
  );
}
function Field({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  maxLength,
  options,
  multiline = false,
  disabled = false,
  min,
  max,
  step,
}) {
  return (
    <label className="bf-field">
      <span>{label}</span>
      {options ? (
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
        >
          {options.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      ) : multiline ? (
        <textarea
          rows={3}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={maxLength}
          required={required}
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          maxLength={maxLength}
          disabled={disabled}
          min={min}
          max={max}
          step={step}
        />
      )}
    </label>
  );
}
function Toggle({ label, checked, onChange }) {
  return (
    <label className="bf-toggle">
      <span>{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  );
}
async function logoToPng(file) {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 8 * 1024 * 1024
  )
    throw Error();
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    let scale = Math.min(1, 512 / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    for (let i = 0; i < 7; i++) {
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL("image/png");
      if (data.length <= 333350) return data;
      scale *= 0.72;
    }
    throw Error();
  } finally {
    URL.revokeObjectURL(url);
  }
}
export default function Settings() {
  const { t } = useTranslation();
  const { store, updateStore, refreshStore } = useAuth();
  const [tab, setTab] = useState("profile"),
    [form, setForm] = useState(() => fromStore(store, "profile")),
    [version, setVersion] = useState(store.updatedAt),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [error, setError] = useState(""),
    [uploading, setUploading] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(fromStore(store, tab));
  const update = (key, value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setNotice("");
    setError("");
  };
  const choose = (next) => {
    if (next === tab) return;
    if (dirty && !window.confirm(t("discard"))) return;
    setTab(next);
    setForm(fromStore(store, next));
    setVersion(store.updatedAt);
    setNotice("");
    setError("");
  };
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const reload = async () => {
    if (dirty && !window.confirm(t("discard"))) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const fresh = await refreshStore();
      setForm(fromStore(fresh, tab));
      setVersion(fresh.updatedAt);
    } catch {
      setError("authError");
    } finally {
      setBusy(false);
    }
  };
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const payload =
        tab === "tax"
          ? {
              ...form,
              defaultRate:
                form.registrationType === "regular"
                  ? Number(form.defaultRate)
                  : 0,
            }
          : form;
      const fresh = await updateStore(tab, payload, version);
      setForm(fromStore(fresh, tab));
      setVersion(fresh.updatedAt);
      setNotice("saved");
    } catch (e) {
      setError(
        e.response?.status === 409
          ? "conflict"
          : e.response?.status === 400
            ? "invalidSettings"
            : "authError",
      );
    } finally {
      setBusy(false);
    }
  };
  const field = (key, props = {}) => (
    <Field
      label={t(key)}
      value={form[key]}
      onChange={(v) => update(key, v)}
      {...props}
    />
  );
  const options = (values) => values.map((v) => [v, t(v)]);
  const toggle = (key) => (
    <Toggle
      key={key}
      label={t(key)}
      checked={form[key]}
      onChange={(v) => update(key, v)}
    />
  );
  const tabs = [
    ["profile", "businessProfile", Building2],
    ["tax", "tax", Percent],
    ["invoice", "invoice", Receipt],
    ["payment", "payment", Wallet],
    ["appearance", "appearance", Palette],
  ];
  return (
    <>
      <div className="bf-heading">
        <div>
          <h1>{t("settings")}</h1>
          <p className="bf-muted">{t("settingsIntro")}</p>
        </div>
        <button
          className="bf-outline"
          disabled={busy || uploading}
          onClick={reload}
        >
          <RefreshCw size={16} />
          {t("reload")}
        </button>
      </div>
      <div className="bf-settings">
        <nav className="bf-settings-nav" aria-label={t("settings")}>
          {tabs.map(([key, label, Icon]) => (
            <button
              type="button"
              key={key}
              disabled={busy || uploading}
              className={"bf-nav " + (tab === key ? "active" : "")}
              aria-pressed={tab === key}
              onClick={() => choose(key)}
            >
              <Icon size={18} />
              <span>{t(label)}</span>
            </button>
          ))}
        </nav>
        <section className="bf-panel bf-settings-panel">
          <h2>{t(tabs.find((x) => x[0] === tab)[1])}</h2>
          {tab === "appearance" ? (
            <>
              <p className="bf-muted">{t("devicePrefs")}</p>
              <Preferences />
            </>
          ) : (
            <form onSubmit={submit}>
              <fieldset disabled={busy || uploading} className="bf-fieldset">
                {tab === "profile" && (
                  <>
                    <div className="bf-logo-row">
                      <div className="bf-logo-preview">
                        {form.logo ? (
                          <img src={form.logo} alt={t("logo")} />
                        ) : (
                          <Building2 size={32} />
                        )}
                      </div>
                      <div>
                        <label className="bf-outline bf-upload">
                          <Upload size={16} />
                          {t("logo")}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              e.target.value = "";
                              if (!file) return;
                              setUploading(true);
                              try {
                                update("logo", await logoToPng(file));
                              } catch {
                                setError("invalidLogo");
                              } finally {
                                setUploading(false);
                              }
                            }}
                          />
                        </label>
                        <p className="bf-muted bf-small">{t("logoHelp")}</p>
                        {form.logo && (
                          <button
                            type="button"
                            className="bf-link"
                            onClick={() => update("logo", "")}
                          >
                            {t("remove")}
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="bf-fields">
                      {field("name", {
                        label: t("businessName"),
                        required: true,
                        maxLength: 120,
                      })}
                      {field("businessType", { options: options(types) })}
                      {field("phone", { type: "tel", maxLength: 25 })}
                      {field("email", { type: "email", maxLength: 254 })}
                      {field("website", { type: "url", maxLength: 250 })}
                      {field("state", { maxLength: 80 })}
                    </div>
                    {field("address", { multiline: true, maxLength: 500 })}
                  </>
                )}
                {tab === "tax" && (
                  <>
                    {field("registrationType", {
                      options: options(["none", "regular", "composition"]),
                      onChange: (v) => {
                        setForm((f) => ({
                          ...f,
                          registrationType: v,
                          gstin: v === "none" ? "" : f.gstin,
                          defaultRate: v === "regular" ? f.defaultRate : 0,
                        }));
                        setNotice("");
                        setError("");
                      },
                    })}
                    {form.registrationType !== "none" &&
                      field("gstin", { required: true, maxLength: 15 })}
                    {form.registrationType === "regular" ? (
                      <>
                        <div className="bf-fields">
                          {field("pricingType", {
                            options: options(["inclusive", "exclusive"]),
                          })}
                          {field("defaultRate", {
                            type: "number",
                            min: 0,
                            max: 100,
                            step: 0.01,
                            required: true,
                          })}
                        </div>
                        <p className="bf-muted">{t("taxHelp")}</p>
                      </>
                    ) : (
                      <p className="bf-info">{t("noTaxHelp")}</p>
                    )}
                  </>
                )}
                {tab === "invoice" && (
                  <>
                    <p className="bf-muted">{t("template")}</p>
                    <div className="bf-template-grid">
                      {templates.map((template) => (
                        <button
                          type="button"
                          aria-pressed={form.template === template}
                          key={template}
                          className={
                            "bf-template " +
                            (form.template === template ? "selected" : "")
                          }
                          onClick={() => {
                            setForm((f) => ({
                              ...f,
                              template,
                              paperSize: template === "thermal" ? "80mm" : "A4",
                            }));
                            setNotice("");
                            setError("");
                          }}
                        >
                          <InvoicePreview
                            store={store}
                            config={{
                              ...form,
                              template,
                              paperSize: template === "thermal" ? "80mm" : "A4",
                            }}
                            mini
                          />
                          <span>
                            {t(template)}
                            {form.template === template && <Check size={16} />}
                          </span>
                        </button>
                      ))}
                    </div>
                    <div className="bf-fields">
                      {field("prefix", { required: true, maxLength: 8 })}
                      {field("brandColor", { type: "color" })}
                      {field("language", {
                        label: t("invoiceLanguage"),
                        options: languageOptions,
                      })}
                      {field("paperSize", {
                        options: (form.template === "thermal"
                          ? ["58mm", "80mm"]
                          : ["A4"]
                        ).map((v) => [v, v]),
                      })}
                    </div>
                    <p className="bf-language-notice">{t("languageNotice")}</p>
                    {field("footer", { multiline: true, maxLength: 300 })}
                    <div className="bf-footer-options">
                      <button
                        type="button"
                        className="bf-outline"
                        onClick={() => update("footer", defaultFooter)}
                      >
                        {t("polishUseFooter")}
                      </button>
                      <button
                        type="button"
                        className="bf-outline"
                        onClick={() => update("footer", "")}
                      >
                        {t("polishHideFooter")}
                      </button>
                    </div>
                    <p className="bf-muted">{t("polishSaveBrand")}</p>
                    {field("terms", { multiline: true, maxLength: 1000 })}
                    {["roundOff", "showLogo", "showPaymentDetails"].map(toggle)}
                    <h3 className="bf-preview-title">{t("preview")}</h3>
                    <div className="bf-preview-wrap">
                      <InvoicePreview store={store} config={form} />
                    </div>
                  </>
                )}
                {tab === "payment" && (
                  <>
                    <h3>{t("paymentMethods")}</h3>
                    {["cash", "upi", "card", "credit"].map(toggle)}
                    <div className="bf-fields">
                      {field("upiId", { maxLength: 100 })}
                      {field("bankName", { maxLength: 100 })}
                      {field("accountName", { maxLength: 120 })}
                      {field("accountNumber", { maxLength: 34 })}
                      {field("ifsc", { maxLength: 11 })}
                    </div>
                    <p className="bf-info">{t("paymentHelp")}</p>
                  </>
                )}
              </fieldset>
              {error && (
                <p role="alert" className="bf-error">
                  {t(error)}
                </p>
              )}
              {notice && (
                <p role="status" className="bf-success">
                  {t(notice)}
                </p>
              )}
              <div className="bf-savebar">
                <span className="bf-muted">{dirty ? t("unsaved") : ""}</span>
                <button
                  className="bf-action"
                  disabled={busy || uploading || !dirty}
                >
                  <Save size={17} />
                  {t(busy ? "processing" : "save")}
                </button>
              </div>
            </form>
          )}
          {tab === "appearance" && error && (
            <p role="alert" className="bf-error">
              {t(error)}
            </p>
          )}
        </section>
      </div>
    </>
  );
}
