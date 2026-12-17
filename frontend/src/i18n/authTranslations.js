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

const resetTranslations = {
    "en": {
        "forgotPassword": "Forgot password?",
        "resetPassword": "Reset password",
        "sendResetCode": "Send reset code",
        "resetInstructions": "If an active BillFlow account matches {{email}}, we sent a 6-digit reset code. The code expires in 10 minutes.",
        "newPassword": "New BillFlow password",
        "confirmPassword": "Confirm new password",
        "passwordMismatch": "The passwords don’t match.",
        "passwordPolicy": "Use at least 12 characters and no more than 72 UTF-8 bytes.",
        "passwordResetDone": "Password reset",
        "signInWithNewPassword": "Sign in with your new BillFlow password. Your previous sessions are no longer valid.",
        "backToSignIn": "Back to sign in"
    },
    "hi": {
        "forgotPassword": "पासवर्ड भूल गए?",
        "resetPassword": "पासवर्ड रीसेट करें",
        "sendResetCode": "रीसेट कोड भेजें",
        "resetInstructions": "अगर {{email}} से कोई सक्रिय BillFlow खाता जुड़ा है, तो 6 अंकों का कोड भेजा गया है। यह 10 मिनट में समाप्त होगा।",
        "newPassword": "नया BillFlow पासवर्ड",
        "confirmPassword": "नया पासवर्ड दोबारा दर्ज करें",
        "passwordMismatch": "दोनों पासवर्ड एक जैसे नहीं हैं।",
        "passwordPolicy": "कम से कम 12 अक्षर और अधिकतम 72 UTF-8 बाइट इस्तेमाल करें।",
        "passwordResetDone": "पासवर्ड बदल गया",
        "signInWithNewPassword": "नए BillFlow पासवर्ड से साइन इन करें। पुराने सेशन बंद हो गए हैं।",
        "backToSignIn": "साइन इन पर लौटें"
    },
    "hi-Latn": {
        "forgotPassword": "Password bhool gaye?",
        "resetPassword": "Password reset karein",
        "sendResetCode": "Reset code bhejein",
        "resetInstructions": "Agar {{email}} se active BillFlow account juda hai, toh 6-digit reset code bheja gaya hai. Yeh 10 minute mein expire hoga.",
        "newPassword": "Naya BillFlow password",
        "confirmPassword": "Naya password dobara daalein",
        "passwordMismatch": "Dono passwords match nahi karte.",
        "passwordPolicy": "Kam se kam 12 characters aur maximum 72 UTF-8 bytes rakhein.",
        "passwordResetDone": "Password reset ho gaya",
        "signInWithNewPassword": "Naye BillFlow password se sign in karo. Purane sessions ab valid nahi hain.",
        "backToSignIn": "Sign in par wapas jaayein"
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

        Object.assign(resource, otpTranslations[language], resetTranslations[language]);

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