import { useTranslation } from "react-i18next";
import {
  languageList,
  languageName,
  normalizeLanguage,
} from "../i18n/languages.mjs";
export default function LanguageSelect({ className = "", compact = false }) {
  const { t, i18n } = useTranslation();
  const code = normalizeLanguage(i18n.language);
  return (
    <select
      className={"bf-language-select " + className}
      aria-label={t("landLanguage", { defaultValue: "Language" })}
      title={t("languageNotice")}
      value={code}
      onChange={(e) => {
        void i18n.changeLanguage(e.target.value);
      }}
      dir="auto"
    >
      {languageList.map((x) => (
        <option key={x.code} value={x.code} lang={x.code}>
          {compact
            ? `${x.native}${["preview", "fallback"].includes(x.coverage) ? " *" : x.coverage === "core" ? " †" : ""}`
            : languageName(x.code)}
        </option>
      ))}
    </select>
  );
}
