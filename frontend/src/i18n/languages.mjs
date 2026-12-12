// One registry for app and invoice selectors. Coverage is deliberately explicit.
export const languageList = [
  ["en", "English", "English", "en-IN", "existing"],
  ["hi", "हिन्दी", "Hindi", "hi-IN", "existing"],
  ["hi-Latn", "Hinglish", "Hinglish", "en-IN", "existing"],
  ["as", "অসমীয়া", "Assamese", "as-IN", "core"],
  ["bn", "বাংলা", "Bengali", "bn-IN", "core"],
  ["brx", "बड़ो", "Bodo", "brx-IN", "preview"],
  ["doi", "डोगरी", "Dogri", "doi-IN", "preview"],
  ["gu", "ગુજરાતી", "Gujarati", "gu-IN", "core"],
  ["kn", "ಕನ್ನಡ", "Kannada", "kn-IN", "core"],
  ["ks-Arab", "کٲشُر", "Kashmiri", "ks-Arab-IN", "preview"],
  ["kok", "कोंकणी", "Konkani", "kok-IN", "preview"],
  ["mai", "मैथिली", "Maithili", "mai-IN", "preview"],
  ["ml", "മലയാളം", "Malayalam", "ml-IN", "core"],
  ["mni-Mtei", "ꯃꯤꯇꯩ ꯂꯣꯟ", "Manipuri", "mni-Mtei-IN", "fallback"],
  ["mr", "मराठी", "Marathi", "mr-IN", "core"],
  ["ne", "नेपाली", "Nepali", "ne-NP", "core"],
  ["or", "ଓଡ଼ିଆ", "Odia", "or-IN", "core"],
  ["pa", "ਪੰਜਾਬੀ", "Punjabi", "pa-Guru-IN", "core"],
  ["sa", "संस्कृतम्", "Sanskrit", "sa-IN", "preview"],
  ["sat-Olck", "ᱥᱟᱱᱛᱟᱲᱤ", "Santali", "sat-Olck-IN", "fallback"],
  ["sd-Arab", "سنڌي", "Sindhi", "sd-Arab-IN", "preview"],
  ["ta", "தமிழ்", "Tamil", "ta-IN", "core"],
  ["te", "తెలుగు", "Telugu", "te-IN", "core"],
  ["ur", "اردو", "Urdu", "ur-IN", "core"],
].map(([code, native, name, locale, coverage]) => ({
  code,
  native,
  name,
  locale,
  coverage,
}));
export const languageCodes = languageList.map((x) => x.code);
export const languageName = (code) => {
  const x = languageList.find((x) => x.code === code);
  return x
    ? `${x.native}${x.coverage === "fallback" ? " (English fallback)" : x.coverage === "preview" ? " (preview)" : x.coverage === "core" ? " (partial)" : ""}`
    : code;
};
export const languageOptions = languageList.map((x) => [
  x.code,
  languageName(x.code),
]);
export const normalizeLanguage = (code) => {
  if (languageCodes.includes(code)) return code;
  const low = String(code || "").toLowerCase();
  return (
    languageList.find((x) => low === x.code.toLowerCase())?.code ||
    languageList.find((x) => low.startsWith(x.code.toLowerCase() + "-"))
      ?.code ||
    { ks: "ks-Arab", sd: "sd-Arab", sat: "sat-Olck", mni: "mni-Mtei" }[low] ||
    "en"
  );
};
export const formatLocale = (code) =>
  languageList.find((x) => x.code === normalizeLanguage(code))?.locale ||
  "en-IN";
export const isRTL = (code) =>
  ["ur", "ks-Arab", "sd-Arab"].includes(normalizeLanguage(code));
export const languageClaim =
  "24 language options · translation coverage varies";
export const languageNotice =
  "Regional translations are partial, preview or English fallback. Untranslated text appears in English. Verify invoice wording before use.";
