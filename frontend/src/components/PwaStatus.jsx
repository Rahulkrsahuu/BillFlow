import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, WifiOff, Smartphone, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { canRegister, isStandalone, installHelp } from "../utils/pwa.mjs";
// Attach early, before React mounts; do not persist prompt or account data.
let promptEvent = null;
let state = {
  online: typeof navigator === "undefined" || navigator.onLine,
  installed: isStandalone(),
  available: false,
  waiting: false,
  workerError: false,
};
const listeners = new Set();
const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const snapshot = () => state;
function update(next) {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn());
}
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    promptEvent = e;
    update({ available: true });
  });
  window.addEventListener("appinstalled", () => {
    promptEvent = null;
    update({ installed: true, available: false });
  });
  window.addEventListener("online", () => update({ online: true }));
  window.addEventListener("offline", () => update({ online: false }));
  window
    .matchMedia?.("(display-mode: standalone)")
    .addEventListener?.("change", () => update({ installed: isStandalone() }));
  if (canRegister()) {
    navigator.serviceWorker
      .register("/billflow-sw.js", { scope: "/", updateViaCache: "none" })
      .then((reg) => {
        const check = () => update({ waiting: Boolean(reg.waiting) });
        check();
        reg.addEventListener("updatefound", () => {
          reg.installing?.addEventListener("statechange", check);
        });
        navigator.serviceWorker.addEventListener("controllerchange", check);
        window.addEventListener("focus", () => {
          reg.update().catch(() => {});
          check();
        });
      })
      .catch(() => update({ workerError: true }));
  }
}
export default function PwaStatus() {
  const { t } = useTranslation();
  const s = useSyncExternalStore(subscribe, snapshot, snapshot);
  const [help, setHelp] = useState(false),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    if (s.installed) setHelp(false);
  }, [s.installed]);
  async function install() {
    if (!promptEvent) {
      setHelp((v) => !v);
      return;
    }
    const event = promptEvent;
    promptEvent = null;
    update({ available: false });
    setBusy(true);
    try {
      await event.prompt();
      await event.userChoice;
    } catch {
      setHelp(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="bf-pwa-status">
      {!s.online && (
        <div className="bf-pwa-warning" role="alert">
          <WifiOff size={17} />
          <span>{t("pwaOffline")}</span>
        </div>
      )}
      {s.waiting && (
        <div className="bf-pwa-warning" role="status">
          <RefreshCw size={17} />
          <span>{t("pwaUpdate")}</span>
        </div>
      )}
      {!s.installed && (
        <div className="bf-pwa-install-row">
          <button
            type="button"
            className="bf-outline bf-pwa-install"
            disabled={busy}
            onClick={install}
          >
            <Download size={17} />
            {t("pwaInstall")}
          </button>
          {help && (
            <p role="status">
              {t(installHelp(navigator.userAgent))}
              {!window.isSecureContext && " " + t("pwaSecure")}
              {s.workerError && " " + t("pwaWorkerError")}
            </p>
          )}
        </div>
      )}
      {s.installed && (
        <div className="bf-pwa-installed">
          <Smartphone size={14} />
          {t("pwaInstalled")}
        </div>
      )}
    </div>
  );
}
