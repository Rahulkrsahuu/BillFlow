import i18n from "./config";
import {
  languageCodes,
  normalizeLanguage,
  isRTL,
  languageClaim,
  languageNotice,
} from "./languages.mjs";
import { regional } from "./regional.mjs";
const storageKey = "billflow-ui-language-v2";
function setup() {
  // Existing translation bundles remain intact. Expand the i18next whitelist as well.
  i18n.options.supportedLngs = [...languageCodes, "cimode"];
  i18n.options.fallbackLng = ["en"];
  const utils = i18n.services?.languageUtils;
  if (utils) {
    utils.supportedLngs = i18n.options.supportedLngs;
    utils.options.supportedLngs = i18n.options.supportedLngs;
    utils.options.fallbackLng = ["en"];
  }
  for (const [code, labels] of Object.entries(regional))
    i18n.addResourceBundle(
      code,
      "translation",
      { languageClaim, languageNotice, ...labels },
      true,
      true,
    );
  const misc = {
    en: {
      languageClaim,
      languageNotice,
      landHome: "Home",
      landOpenMenu: "Open menu",
      landCloseMenu: "Close menu",
      landPreferences: "Preferences",
      landNavigation: "Main navigation",
      landLanguageTitle: "Choose your language",
      landGst: "GST-aware",
      landDevices: "Mobile + desktop",
      landLanguage: "Language",
      sampleProduct: "Sample product",
      sampleService: "Sample service",
    },
    hi: {
      languageClaim: "24 भाषा विकल्प · अनुवाद की उपलब्धता अलग-अलग है",
      languageNotice:
        "क्षेत्रीय अनुवाद आंशिक या पूर्वावलोकन में हैं। बाकी पाठ अंग्रेज़ी में है। बिल की भाषा जाँचें।",
      landHome: "होम",
      landOpenMenu: "मेन्यू खोलें",
      landCloseMenu: "मेन्यू बंद करें",
      landPreferences: "सेटिंग्स",
      landNavigation: "मुख्य नेविगेशन",
      landLanguageTitle: "अपनी भाषा चुनें",
      landGst: "GST के अनुसार बिलिंग",
      landDevices: "मोबाइल + डेस्कटॉप",
      landLanguage: "भाषा",
      sampleProduct: "नमूना उत्पाद",
      sampleService: "नमूना सेवा",
    },
    "hi-Latn": {
      languageClaim: "24 language options · translation coverage alag hai",
      languageNotice:
        "Regional translations partial ya preview hain. Baaki text English mein hai. Invoice wording verify karein.",
      landHome: "Home",
      landOpenMenu: "Menu kholein",
      landCloseMenu: "Menu band karein",
      landPreferences: "Preferences",
      landNavigation: "Main navigation",
      landLanguageTitle: "Apni language chunein",
      landLanguage: "Language",
      sampleProduct: "Sample product",
      sampleService: "Sample service",
    },
  };
  for (const [code, labels] of Object.entries(misc))
    i18n.addResourceBundle(code, "translation", labels, true, true);
  const apply = (code) => {
    const lng = normalizeLanguage(code);
    document.documentElement.lang = lng;
    document.documentElement.dir = isRTL(lng) ? "rtl" : "ltr";
    try {
      localStorage.setItem(storageKey, lng);
    } catch {}
  };
  let saved;
  try {
    saved = localStorage.getItem(storageKey);
  } catch {}
  i18n.on("languageChanged", apply);
  if (saved && normalizeLanguage(saved) !== i18n.language)
    i18n.changeLanguage(normalizeLanguage(saved)).catch(() => {});
  else apply(i18n.language);
}
if (i18n.isInitialized) setup();
else i18n.on("initialized", setup);
