import { useState } from "react";

import {
    ScanBarcode,
    Eye,
    EyeOff,
    ArrowRight
} from "lucide-react";

import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { useAuth } from "../providers/AuthProvider";
import Preferences from "../components/Preferences";

export default function AuthPage({ isRegister = false }) {

    const { t } = useTranslation();

    const { login, register } = useAuth();

    const [form, setForm] = useState({
        name: "",
        email: "",
        password: ""
    });

    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const update = (e) => {
        setForm((prev) => ({
            ...prev,
            [e.target.name]: e.target.value
        }));
    };

    const handleSubmit = async (e) => {

        e.preventDefault();

        setLoading(true);
        setError("");

        try {

            if (isRegister) {
                await register(form);
            } else {
                await login({
                    email: form.email,
                    password: form.password
                });
            }

        } catch (err) {

            const status = err.response?.status;

            setError(
                status === 401 ? "invalidCredentials" :
                status === 409 ? "accountExists" :
                status === 400 ? "invalidDetails" :
                "authError"
            );

        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen grid lg:grid-cols-2">

            {/* Branding section */}

            <aside className="hidden lg:flex flex-col
                justify-between p-12 bg-[#1E1B4B]
                text-white">

                <div className="flex items-center gap-3">

                    <div className="bg-indigo-500
                        rounded-xl p-3">
                        <ScanBarcode size={28} />
                    </div>

                    <h1 className="text-3xl font-bold">
                        billflow.
                    </h1>

                </div>

                <div>

                    <div className="w-24 h-24 rounded-3xl
                        bg-indigo-500/20 border
                        border-indigo-400/30 flex
                        items-center justify-center mb-10">

                        <ScanBarcode size={48}
                            className="text-indigo-300"
                        />

                    </div>

                    <h2 className="text-5xl font-bold
                        leading-tight max-w-lg">
                        {t("tagline")}
                    </h2>

                    <p className="mt-6 text-indigo-200">
                        POS · Inventory · Invoices
                    </p>

                </div>

                <p className="text-sm text-indigo-300">
                    © {new Date().getFullYear()} BillFlow
                </p>

            </aside>

            {/* Form section */}

            <main className="flex flex-col px-6 py-6">

                <header className="flex justify-between
                    items-center gap-3 flex-wrap">

                    <h1 className="lg:hidden text-xl
                        font-bold text-indigo-500">
                        billflow.
                    </h1>

                    <div className="ml-auto">
                        <Preferences />
                    </div>

                </header>

                <div className="flex-1 flex
                    items-center justify-center py-12">

                    <form
                        onSubmit={handleSubmit}
                        className="w-full max-w-sm"
                    >

                        <h2 className="text-3xl
                            font-extrabold mb-8">
                            {t(isRegister
                                ? "register"
                                : "login")}
                        </h2>

                        {error && (
                            <div role="alert"
                                className="p-3 mb-4 rounded-lg
                                bg-red-500/10 text-red-500
                                text-sm">
                                {t(error)}
                            </div>
                        )}

                        {isRegister && (
                            <label className="bf-label">

                                {t("name")}

                                <input
                                    className="bf-input"
                                    name="name"
                                    autoComplete="name"
                                    value={form.name}
                                    onChange={update}
                                    maxLength={80}
                                    required
                                />

                            </label>
                        )}

                        <label className="bf-label">

                            {t("email")}

                            <input
                                className="bf-input"
                                type="email"
                                name="email"
                                autoComplete="email"
                                value={form.email}
                                onChange={update}
                                required
                            />

                        </label>

                        <label className="bf-label">

                            {t("password")}

                            <div className="relative">

                                <input
                                    className="bf-input pr-12"
                                    type={showPassword
                                        ? "text"
                                        : "password"}
                                    name="password"
                                    autoComplete={isRegister
                                        ? "new-password"
                                        : "current-password"}
                                    minLength={isRegister
                                        ? 12 : undefined}
                                    value={form.password}
                                    onChange={update}
                                    required
                                />

                                <button
                                    type="button"
                                    aria-label={showPassword
                                        ? "Hide password"
                                        : "Show password"}
                                    onClick={() =>
                                        setShowPassword(
                                            !showPassword
                                        )
                                    }
                                    className="absolute right-4
                                    top-1/2 -translate-y-1/2"
                                >
                                    {showPassword
                                        ? <EyeOff size={18} />
                                        : <Eye size={18} />}
                                </button>

                            </div>

                        </label>

                        <button
                            disabled={loading}
                            className="bf-button"
                        >
                            {loading
                                ? t("processing")
                                : t(isRegister
                                    ? "register"
                                    : "login")}

                            <ArrowRight size={18} />

                        </button>

                        <p className="text-center text-sm
                            mt-6 text-[var(--text-secondary)]">

                            {t(isRegister
                                ? "existingAccount"
                                : "newAccount")}{" "}

                            <Link
                                to={isRegister
                                    ? "/login"
                                    : "/register"}
                                className="font-semibold
                                text-[var(--accent)]"
                            >
                                {t(isRegister
                                    ? "login"
                                    : "register")}
                            </Link>

                        </p>

                    </form>

                </div>

            </main>

        </div>
    );
}