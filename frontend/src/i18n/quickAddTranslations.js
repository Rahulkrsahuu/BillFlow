import i18n from "./config";
const rows = [
  [
    "qaScanAdd",
    "Scan & add product",
    "स्कैन करके उत्पाद जोड़ें",
    "Scan karke product add karein",
  ],
  [
    "qaScanIntro",
    "Scan an existing label or upload a clear barcode photo.",
    "बारकोड स्कैन करें या साफ़ फोटो चुनें।",
    "Barcode scan karein ya clear photo select karein.",
  ],
  ["qaCameraDevice", "Camera device", "कैमरा चुनें", "Camera select karein"],
  [
    "qaAutoCamera",
    "Automatic / rear preferred",
    "स्वचालित / पीछे का कैमरा",
    "Automatic / rear camera preferred",
  ],
  [
    "qaFocusTip",
    "Use good lighting, keep the entire barcode visible and move slowly until sharp.",
    "अच्छी रोशनी में पूरा बारकोड साफ़ दिखाएँ।",
    "Achhi light mein poora barcode clear dikhayein.",
  ],
  ["qaPhoto", "Scan from photo", "फोटो से स्कैन करें", "Photo se scan karein"],
  [
    "qaPhotoLarge",
    "Choose an image under 20 MB.",
    "20 MB से छोटी फोटो चुनें।",
    "20 MB se chhoti photo select karein.",
  ],
  [
    "qaPhotoReading",
    "Reading barcode from photo…",
    "फोटो से बारकोड पढ़ रहे हैं…",
    "Photo se barcode read ho raha hai…",
  ],
  [
    "qaPhotoFailed",
    "No readable barcode. Try a sharp, cropped image or manual entry.",
    "बारकोड नहीं पढ़ा गया। साफ़ फोटो या मैनुअल एंट्री आज़माएँ।",
    "Barcode nahi padha gaya. Clear photo ya manual entry try karein.",
  ],
  ["qaDetected", "Barcode", "बारकोड", "Barcode"],
  [
    "qaAddDetected",
    "Add this product",
    "यह उत्पाद जोड़ें",
    "Ye product add karein",
  ],
  [
    "qaExisting",
    "View in inventory",
    "स्टॉक में देखें",
    "Inventory mein dekhein",
  ],
  [
    "qaQuickHint",
    "Enter the essential product details. Additional fields are optional unless applicable.",
    "ज़रूरी जानकारी भरें। अन्य विवरण आवश्यकता के अनुसार भरें।",
    "Zaroori details bharein. Baaki details zaroorat ke hisaab se.",
  ],
  [
    "qaCostTaxHint",
    "Enter actual cost for accurate profit reports. Verify the applicable tax rate before selling.",
    "सही लाभ रिपोर्ट के लिए खरीद मूल्य और बिक्री से पहले लागू कर दर जाँचें।",
    "Profit report ke liye actual cost aur sale se pehle applicable tax verify karein.",
  ],
  ["qaAdvanced", "Advanced details", "अतिरिक्त जानकारी", "Advanced details"],
  [
    "qaSaveNext",
    "Save & scan next",
    "सहेजें और अगला स्कैन करें",
    "Save karke agla scan karein",
  ],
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
