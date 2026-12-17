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

const otpTranslations = {
    "en": {
        "billflowPassword": "BillFlow password",
        "verifyEmail": "Verify email",
        "emailCode": "6-digit code",
        "otpInstructions": "We sent a 6-digit code to {{email}}. It expires in 10 minutes. Check spam if you don’t see it.",
        "resendCode": "Resend code",
        "startOver": "Start over",
        "otpResent": "A new code was sent. Use the most recent email.",
        "invalidOtp": "This code is wrong or has expired. Resend a code or start over.",
        "otpCooldown": "Too many requests. Wait at least a minute before trying again.",
        "otpUnavailable": "BillFlow couldn’t send a verification email. Try again later."
    },
    "hi": {
        "billflowPassword": "BillFlow का पासवर्ड",
        "verifyEmail": "ईमेल सत्यापित करें",
        "emailCode": "6 अंकों का कोड",
        "otpInstructions": "{{email}} पर 6 अंकों का कोड भेजा गया है। यह 10 मिनट में समाप्त होगा। ईमेल न दिखे तो स्पैम फ़ोल्डर देखें।",
        "resendCode": "कोड फिर से भेजें",
        "startOver": "फिर से शुरू करें",
        "otpResent": "नया कोड भेजा गया है। सबसे नया ईमेल देखें।",
        "invalidOtp": "कोड गलत है या समाप्त हो गया है। नया कोड मँगाएँ या फिर से शुरू करें।",
        "otpCooldown": "बहुत अधिक अनुरोध। दोबारा कोशिश करने से पहले कम से कम एक मिनट रुकें।",
        "otpUnavailable": "सत्यापन ईमेल नहीं भेजा जा सका। बाद में फिर कोशिश करें।"
    },
    "hi-Latn": {
        "billflowPassword": "BillFlow ka password",
        "verifyEmail": "Email verify karein",
        "emailCode": "6-digit code",
        "otpInstructions": "{{email}} par 6-digit code bheja hai. Yeh 10 minute mein expire hoga. Email na dikhe toh spam check karein.",
        "resendCode": "Code dobara bhejein",
        "startOver": "Phir se shuru karein",
        "otpResent": "Naya code bheja hai. Sabse naya email check karein.",
        "invalidOtp": "Code galat hai ya expire ho gaya hai. Naya code mangayein ya phir se shuru karein.",
        "otpCooldown": "Bahut zyada requests. Dobara try karne se pehle kam se kam ek minute rukein.",
        "otpUnavailable": "Verification email nahi bhej paaye. Baad mein try karein."
    }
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

        Object.assign(resource, otpTranslations[language]);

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