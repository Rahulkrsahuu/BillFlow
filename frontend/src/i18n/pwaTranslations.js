import i18n from "./config";
const rows = [
  [
    "pwaInstall",
    "Install BillFlow",
    "BillFlow इंस्टॉल करें",
    "BillFlow install karein",
  ],
  ["pwaInstalled", "App mode", "ऐप मोड", "App mode"],
  [
    "pwaOffline",
    "Offline. Billing requires a connection. Verify interrupted payments before retrying.",
    "ऑफ़लाइन। बिलिंग के लिए कनेक्शन आवश्यक है। दोबारा प्रयास से पहले भुगतान जाँचें।",
    "Offline. Billing ke liye connection chahiye. Retry se pehle payment verify karein.",
  ],
  [
    "pwaUpdate",
    "Update ready. Finish your work, close all BillFlow windows and reopen.",
    "अपडेट तैयार है। काम पूरा करके सभी BillFlow विंडो बंद करें और फिर खोलें।",
    "Update ready hai. Kaam poora karke sabhi BillFlow windows band karein aur dobara kholein.",
  ],
  [
    "pwaIOS",
    "In Safari, tap Share, then Add to Home Screen.",
    "Safari में Share, फिर Add to Home Screen चुनें।",
    "Safari mein Share, phir Add to Home Screen chunein.",
  ],
  [
    "pwaBrowser",
    "Use the browser menu to install or add to home screen, if supported.",
    "ब्राउज़र मेन्यू से Install या Add to Home Screen चुनें, यदि उपलब्ध हो।",
    "Browser menu se Install ya Add to Home Screen chunein, agar available ho.",
  ],
  [
    "pwaSecure",
    "Installation needs HTTPS or localhost.",
    "इंस्टॉल करने के लिए HTTPS या localhost चाहिए।",
    "Installation ke liye HTTPS ya localhost chahiye.",
  ],
  [
    "pwaWorkerError",
    "Offline setup unavailable. Reload and retry.",
    "ऑफ़लाइन सेटअप उपलब्ध नहीं। फिर प्रयास करें।",
    "Offline setup unavailable. Reload karein.",
  ],
  ["pwaMore", "More", "और", "Aur"],
  ["pwaFocus", "Focus scanner", "बड़ा स्कैनर", "Bada scanner"],
  ["pwaExitFocus", "Exit focus", "वापस जाएँ", "Wapas jaayein"],
];
["en", "hi", "hi-Latn"].forEach((lng, i) =>
  i18n.addResourceBundle(
    lng,
    "translation",
    Object.fromEntries(rows.map((r) => [r[0], r[i + 1]])),
    true,
    true,
  ),
);
