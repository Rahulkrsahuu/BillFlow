import i18n from "./config";

const keys = [
    "login",
    "register",
    "name",
    "email",
    "password",
    "newAccount",
    "existingAccount",
    "processing",
    "logout",
    "setupBusiness",
    "businessName",
    "businessType",
    "phone",
    "address",
    "continue",
    "authError",
    "retry",
    "invalidCredentials",
    "accountExists",
    "invalidDetails"
];

const translations = {

    en: [
        "Sign in",
        "Create account",
        "Full name",
        "Email address",
        "Password",
        "Don't have an account?",
        "Already have an account?",
        "Please wait...",
        "Sign out",
        "Set up your business",
        "Business name",
        "Business type",
        "Phone number",
        "Address",
        "Continue",
        "Something went wrong. Try again.",
        "Retry",
        "Invalid email or password.",
        "Account already exists.",
        "Check the details you entered."
    ],

    hi: [
        "लॉगिन करें",
        "खाता बनाएँ",
        "पूरा नाम",
        "ईमेल पता",
        "पासवर्ड",
        "खाता नहीं है?",
        "पहले से खाता है?",
        "कृपया प्रतीक्षा करें...",
        "लॉगआउट",
        "अपना व्यवसाय सेट करें",
        "व्यवसाय का नाम",
        "व्यवसाय का प्रकार",
        "फोन नंबर",
        "पता",
        "आगे बढ़ें",
        "कुछ गलत हुआ। पुनः प्रयास करें।",
        "पुनः प्रयास करें",
        "ईमेल या पासवर्ड गलत है।",
        "खाता पहले से मौजूद है।",
        "दर्ज की गई जानकारी जाँचें।"
    ],

    "hi-Latn": [
        "Login karein",
        "Account banayein",
        "Poora naam",
        "Email address",
        "Password",
        "Account nahi hai?",
        "Pehle se account hai?",
        "Please wait...",
        "Logout",
        "Apna business setup karein",
        "Business ka naam",
        "Business type",
        "Phone number",
        "Address",
        "Aage badhein",
        "Kuch galat hua. Dobara try karein.",
        "Retry",
        "Email ya password galat hai.",
        "Account pehle se hai.",
        "Enter ki gayi details check karein."
    ]
};

const businessTypes = {
    en: [
        "Supermarket", "Grocery", "Pharmacy",
        "Fashion", "Electronics", "Restaurant", "Other"
    ],
    hi: [
        "सुपरमार्केट", "किराना", "दवाई की दुकान",
        "कपड़े", "इलेक्ट्रॉनिक्स", "रेस्टोरेंट", "अन्य"
    ],
    "hi-Latn": [
        "Supermarket", "Kirana", "Medical Store",
        "Clothing", "Electronics", "Restaurant", "Other"
    ]
};

const typeKeys = [
    "supermarket", "grocery", "pharmacy",
    "fashion", "electronics", "restaurant", "other"
];

Object.entries(translations).forEach(
    ([language, values]) => {

        const resource = Object.fromEntries(
            keys.map((key, index) => [
                key,
                values[index]
            ])
        );

        typeKeys.forEach((key, index) => {
            resource[key] =
                businessTypes[language][index];
        });

        i18n.addResourceBundle(
            language,
            "translation",
            resource,
            true,
            true
        );
    }
);