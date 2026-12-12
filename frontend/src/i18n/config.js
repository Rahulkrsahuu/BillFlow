import i18n from "i18next";
import { initReactI18next } from "react-i18next";

const resources = {
  en: {
    translation: {
      welcome: "Welcome to BillFlow",
      tagline: "Business without boundaries.",
      dashboard: "Dashboard",
      billing: "Point of Sale",
      inventory: "Inventory",
      invoices: "Invoices",
      settings: "Settings",
      light: "Light",
      dark: "Dark",
      system: "System",
      language: "Language",
      theme: "Theme"
    }
  },

  hi: {
    translation: {
      welcome: "BillFlow में आपका स्वागत है",
      tagline: "बिना सीमाओं के व्यापार।",
      dashboard: "डैशबोर्ड",
      billing: "बिलिंग",
      inventory: "स्टॉक",
      invoices: "बिल",
      settings: "सेटिंग्स",
      light: "लाइट",
      dark: "डार्क",
      system: "सिस्टम",
      language: "भाषा",
      theme: "थीम"
    }
  },

  "hi-Latn": {
    translation: {
      welcome: "BillFlow mein aapka swagat hai",
      tagline: "Business bina kisi boundary ke.",
      dashboard: "Dashboard",
      billing: "Billing",
      inventory: "Stock",
      invoices: "Bills",
      settings: "Settings",
      light: "Light",
      dark: "Dark",
      system: "System",
      language: "Language",
      theme: "Theme"
    }
  }
};

const savedLanguage =
  localStorage.getItem("billflow-language");

i18n.use(initReactI18next).init({
  resources,
  lng: savedLanguage || "en",
  fallbackLng: "en",
  supportedLngs: ["en", "hi", "hi-Latn"],
  interpolation: {
    escapeValue: false
  }
});

function updateLanguage(language) {
  document.documentElement.lang = language;
  document.documentElement.dir = i18n.dir(language);

  localStorage.setItem(
    "billflow-language",
    language
  );
}

updateLanguage(i18n.language);

i18n.on("languageChanged", updateLanguage);

export default i18n;
