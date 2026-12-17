import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { ScanBarcode } from "lucide-react";
import api from "../services/api";
import Preferences from "../components/Preferences";

export default function ResetPassword() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [challenge, setChallenge] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function clear() {
    setChallenge("");
    setCode("");
    setPassword("");
    setConfirmation("");
    setError("");
    setNotice("");
  }

  function showError(err) {
    const response = err.response;
    setError(response?.data?.code === "INVALID_OTP" ? "invalidOtp" :
      response?.data?.code === "INVALID_PASSWORD" ? "passwordPolicy" :
      response?.data?.code === "EMAIL_UNAVAILABLE" ? "otpUnavailable" :
      response?.status === 429 ? "otpCooldown" :
      response?.status === 400 ? "invalidDetails" : "authError");
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setNotice("");
    if (challenge && password !== confirmation) {
      setError("passwordMismatch");
      return;
    }
    setBusy(true);
    try {
      if (!challenge) {
        const { data } = await api.post("/auth/password/forgot", { email });
        setChallenge(data.challenge);
      } else {
        await api.post("/auth/password/reset", { challenge, code, password });
        clear();
        setDone(true);
      }
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api.post("/auth/otp/resend", { challenge });
      setCode("");
      setNotice("resetInstructions");
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-5 py-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <Link to="/login" className="inline-flex items-center gap-2 text-xl font-bold text-indigo-500">
          <ScanBarcode size={25} /> billflow.
        </Link>
        <Preferences />
      </header>
      <section className="mx-auto my-12 max-w-md rounded-2xl border p-5 sm:p-8 border-[var(--border)]" aria-labelledby="reset-title">
        <h1 id="reset-title" className="mb-4 text-3xl font-extrabold">
          {t(done ? "passwordResetDone" : challenge ? "resetPassword" : "forgotPassword")}
        </h1>
        {done ? (
          <p role="status" className="mb-6 text-sm">{t("signInWithNewPassword")}</p>
        ) : (
          <form onSubmit={submit}>
            {error && <p role="alert" className="mb-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-500">{t(error)}</p>}
            {notice && <p role="status" className="mb-4 text-sm">{t(notice, { email: email.trim() })}</p>}
            {challenge ? (
              <>
                {!notice && <p className="mb-4 text-sm">{t("resetInstructions", { email: email.trim() })}</p>}
                <label className="bf-label">{t("emailCode")}
                  <input className="bf-input" value={code} onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, ""))}
                    inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" required />
                </label>
                <label className="bf-label">{t("newPassword")}
                  <input className="bf-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password" minLength={12} aria-describedby="password-policy" required />
                </label>
                <p id="password-policy" className="mb-4 text-sm text-[var(--text-secondary)]">{t("passwordPolicy")}</p>
                <label className="bf-label">{t("confirmPassword")}
                  <input className="bf-input" type="password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)}
                    autoComplete="new-password" minLength={12} required />
                </label>
              </>
            ) : (
              <label className="bf-label">{t("email")}
                <input className="bf-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email" maxLength={254} required />
              </label>
            )}
            <button className="bf-button" type="submit" disabled={busy || Boolean(challenge && code.length !== 6)}>
              {t(busy ? "processing" : challenge ? "resetPassword" : "sendResetCode")}
            </button>
            {challenge && (
              <div className="mt-4 flex flex-wrap justify-between gap-3 text-sm text-[var(--accent)]">
                <button type="button" className="font-semibold" disabled={busy} onClick={resend}>{t("resendCode")}</button>
                <button type="button" className="font-semibold" disabled={busy} onClick={clear}>{t("startOver")}</button>
              </div>
            )}
          </form>
        )}
        <Link to="/login" className="mt-6 inline-block text-sm font-semibold text-[var(--accent)]">{t("backToSignIn")}</Link>
      </section>
    </main>
  );
}
