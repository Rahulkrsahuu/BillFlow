import { languageCodes, formatLocale } from "../i18n/languages.mjs";
import { footerTranslations } from "../i18n/regional.mjs";
export const templates = [
  "minimal",
  "modern",
  "corporate",
  "thermal",
  "luxury",
  "digital",
];
export const papers = ["A4", "58mm", "80mm"];
export const languages = languageCodes;
export function preferences(s = {}) {
  return {
    template: templates.includes(s.template) ? s.template : "modern",
    paperSize: papers.includes(s.paperSize) ? s.paperSize : "A4",
    language: languages.includes(s.language) ? s.language : "en",
    brandColor: /^#[0-9a-f]{6}$/i.test(s.brandColor || "")
      ? s.brandColor
      : "#4F46E5",
    showLogo: s.showLogo !== false,
    showPaymentDetails: s.showPaymentDetails !== false,
    footer: displayFooter(s.footer, s.language),
    terms: s.terms || "",
  };
}
export const money = (paise, lang = "en") =>
  new Intl.NumberFormat(formatLocale(lang), {
    style: "currency",
    currency: "INR",
  }).format((paise ?? 0) / 100);
export const invoiceDate = (value, lang = "en") =>
  new Intl.DateTimeFormat(formatLocale(lang), {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
export const safeLogo = (v) =>
  typeof v === "string" &&
  v.length <= 350000 &&
  /^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(v)
    ? v
    : "";
export const shareText = (i, t, lang) =>
  [
    i.business?.name,
    `${t(i.documentType)}: ${i.number}`,
    invoiceDate(i.issuedAt, lang),
    `${t("invTotal")}: ${money(i.billing.totalPaise, lang)}`,
    i.creditPaise > 0
      ? `${t("custDueAtSale")}: ${money(i.creditPaise, lang)}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");

export const legacyFooter = "Thank you for your business!";
export const defaultFooter = "We appreciate your visit. See you again!";
export function displayFooter(value, language = "en") {
  if (value !== legacyFooter && value !== defaultFooter)
    return typeof value === "string" ? value : "";
  return (
    {
      en: defaultFooter,
      hi: "आपके आने के लिए धन्यवाद। फिर मिलेंगे!",
      "hi-Latn": "Aapke aane ke liye shukriya. Phir milenge!",
      ...footerTranslations,
    }[language] || defaultFooter
  );
}
// Historical invoice logo always takes priority. Current logo is a preview-only fallback.
export function resolveLogo(snapshot, current, allowCurrent = false) {
  return safeLogo(snapshot) || (allowCurrent ? safeLogo(current) : "");
}
export function brandInk(color) {
  if (!/^#[0-9a-f]{6}$/i.test(color || "")) return "#ffffff";
  const rgb = [1, 3, 5]
    .map((i) => parseInt(color.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2] > 0.179
    ? "#111827"
    : "#ffffff";
}
