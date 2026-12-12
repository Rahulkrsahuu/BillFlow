import { useState } from "react";
import { Store } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useAuth } from "../providers/AuthProvider";
import Preferences from "../components/Preferences";

export default function Onboarding() {

    const { t } = useTranslation();
    const { createStore } = useAuth();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(false);

    const [form, setForm] = useState({
        name: "",
        businessType: "supermarket",
        phone: "",
        address: ""
    });

    const types = [
        "supermarket",
        "grocery",
        "pharmacy",
        "fashion",
        "electronics",
        "restaurant",
        "other"
    ];

    const update = (e) => {
        setForm((prev) => ({
            ...prev,
            [e.target.name]: e.target.value
        }));
    };

    const handleSubmit = async (e) => {

        e.preventDefault();

        setLoading(true);
        setError(false);

        try {
            await createStore(form);
        } catch {
            setError(true);
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="min-h-screen px-6 py-6">

            <header className="flex justify-end">
                <Preferences />
            </header>

            <form
                onSubmit={handleSubmit}
                className="max-w-xl mx-auto mt-12
                bg-[var(--surface)] border
                border-[var(--border)]
                rounded-2xl p-6 md:p-10"
            >

                <div className="w-14 h-14 rounded-xl
                    bg-indigo-600 text-white flex
                    items-center justify-center mb-6">

                    <Store size={28} />

                </div>

                <h1 className="text-3xl font-bold mb-8">
                    {t("setupBusiness")}
                </h1>

                {error && (
                    <p role="alert"
                        className="text-red-500 mb-4">
                        {t("authError")}
                    </p>
                )}

                <label className="bf-label">

                    {t("businessName")}

                    <input
                        name="name"
                        className="bf-input"
                        value={form.name}
                        onChange={update}
                        maxLength={120}
                        required
                    />

                </label>

                <label className="bf-label">

                    {t("businessType")}

                    <select
                        name="businessType"
                        className="bf-input"
                        value={form.businessType}
                        onChange={update}
                    >

                        {types.map((type) => (
                            <option key={type} value={type}>
                                {t(type)}
                            </option>
                        ))}

                    </select>

                </label>

                <label className="bf-label">

                    {t("phone")}

                    <input
                        type="tel"
                        name="phone"
                        className="bf-input"
                        value={form.phone}
                        onChange={update}
                        maxLength={25}
                    />

                </label>

                <label className="bf-label">

                    {t("address")}

                    <textarea
                        name="address"
                        className="bf-input"
                        rows={3}
                        value={form.address}
                        onChange={update}
                        maxLength={500}
                    />

                </label>

                <button
                    className="bf-button"
                    disabled={loading}
                >
                    {t(loading
                        ? "processing"
                        : "continue")}
                </button>

            </form>

        </main>
    );
}