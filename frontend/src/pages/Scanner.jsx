import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import {
  Camera,
  ScanBarcode,
  Flashlight,
  Volume2,
  VolumeX,
  Package,
  CheckCircle2,
  Square,
  RefreshCw,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { BarcodeFormat, DecodeHintType } from "@zxing/library";
import "../i18n/quickAddTranslations";
import api from "../services/api";
import { useAuth } from "../providers/AuthProvider";
import { lookupCandidates } from "../utils/quickAdd.mjs";
import { normalizeBarcode, createScanGate } from "../utils/scanner.mjs";
import "../scanner.css";

export default function Scanner() {
  const { t, i18n } = useTranslation();
  const { store } = useAuth();
  const [params] = useSearchParams();
  const addMode = params.get("mode") === "add";
  const billingMode = params.get("mode") === "billing";
  const [cartStatus, setCartStatus] = useState("");
  const [cartError, setCartError] = useState("");
  const [focus, setFocus] = useState(false);
  useEffect(() => {
    if (!focus) return;
    const onKey = (e) => {
      if (e.key === "Escape") setFocus(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [focus]);
  const [devices, setDevices] = useState([]),
    [device, setDevice] = useState(""),
    [resolution, setResolution] = useState(""),
    [photoBusy, setPhotoBusy] = useState(false);
  const photoLock = useRef(false);
  function makeReader() {
    const hints = new Map();
    hints.set(DecodeHintType.TRY_HARDER, true);
    hints.set(DecodeHintType.POSSIBLE_FORMATS, [
      BarcodeFormat.EAN_13,
      BarcodeFormat.EAN_8,
      BarcodeFormat.UPC_A,
      BarcodeFormat.UPC_E,
      BarcodeFormat.CODE_128,
      BarcodeFormat.CODE_39,
      BarcodeFormat.ITF,
      BarcodeFormat.CODABAR,
    ]);
    return new BrowserMultiFormatReader(hints);
  }
  const video = useRef(null),
    starting = useRef(false),
    controls = useRef(null),
    generation = useRef(0),
    alive = useRef(false),
    pending = useRef(false),
    lookup = useRef(null),
    gate = useRef(createScanGate()),
    audio = useRef(null),
    soundRef = useRef(true);
  const [camera, setCamera] = useState("off"),
    [torch, setTorch] = useState(false),
    [torchAvailable, setTorchAvailable] = useState(false),
    [sound, setSound] = useState(true),
    [code, setCode] = useState(""),
    [status, setStatus] = useState(""),
    [product, setProduct] = useState(null),
    [busy, setBusy] = useState(false),
    [history, setHistory] = useState([]),
    [paused, setPaused] = useState(false);
  function stop() {
    generation.current++;
    const c = controls.current;
    controls.current = null;
    if (c)
      Promise.resolve()
        .then(() => c.stop())
        .catch(() => {});
    const stream = video.current?.srcObject;
    stream?.getTracks?.().forEach((track) => track.stop());
    if (video.current) video.current.srcObject = null;
    if (alive.current) {
      setCamera("off");
      setTorch(false);
      setTorchAvailable(false);
      setResolution("");
    }
  }
  useEffect(() => {
    alive.current = true;
    const onHidden = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      alive.current = false;
      document.removeEventListener("visibilitychange", onHidden);
      stop();
      lookup.current?.abort();
      audio.current?.close().catch(() => {});
      audio.current = null;
    };
  }, []);
  function prepareAudio() {
    if (!soundRef.current) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (Audio) {
        audio.current ??= new Audio();
        audio.current.resume().catch(() => {});
      }
    } catch {
      /* optional */
    }
  }
  function feedback() {
    try {
      navigator.vibrate?.(70);
    } catch {
      /* optional */
    }
    if (!soundRef.current) return;
    try {
      const a = audio.current;
      if (a?.state === "running") {
        const o = a.createOscillator(),
          g = a.createGain();
        o.frequency.value = 880;
        g.gain.value = 0.07;
        o.connect(g);
        g.connect(a.destination);
        o.start();
        o.stop(a.currentTime + 0.1);
      }
    } catch {
      /* optional */
    }
  }
  async function resolve(raw) {
    if (pending.current) return;
    const value = normalizeBarcode(raw);
    if (!value) {
      setStatus("scanInvalid");
      return;
    }
    if (!gate.current.take()) return;
    pending.current = true;
    setCartStatus("");
    setCartError("");
    setBusy(true);
    setPaused(true);
    setCode(value);
    setStatus("scanSearching");
    setProduct(null);
    const controller = new AbortController();
    lookup.current = controller;
    try {
      let data;
      const candidates = lookupCandidates(value);
      for (let i = 0; i < candidates.length; i++) {
        try {
          const result = await api.get(
            "/products/barcode/" + encodeURIComponent(candidates[i]),
            { signal: controller.signal },
          );
          data = result.data;
          break;
        } catch (err) {
          if (err.response?.status !== 404 || i === candidates.length - 1)
            throw err;
        }
      }
      if (!alive.current || controller.signal.aborted) return;
      setProduct(data.product);
      setStatus("scanFound");
      setHistory((h) =>
        [
          {
            id: data.product._id,
            name: data.product.name,
            code: value,
            time: Date.now(),
          },
          ...h,
        ].slice(0, 10),
      );
      feedback();
      if (billingMode) {
        setCartStatus("processing");
        try {
          await api.post("/cart/change", {
            action: "add",
            productId: data.product._id,
            quantityMilli: 1000,
            operationId: crypto.randomUUID(),
          });
          if (alive.current) setCartStatus("posAdded");
        } catch (err) {
          if (alive.current) {
            setCartStatus("");
            setCartError(err.response?.data?.message || "posUncertain");
          }
        }
      }
    } catch (e) {
      if (!alive.current || controller.signal.aborted) return;
      setStatus(
        e.response?.status === 404
          ? "scanMissing"
          : e.response?.status === 401
            ? "scanSession"
            : e.response?.status === 400
              ? "scanInvalid"
              : "scanNetwork",
      );
    } finally {
      pending.current = false;
      if (alive.current && !controller.signal.aborted) setBusy(false);
    }
  }
  function next() {
    if (pending.current) return;
    gate.current.reset();
    setPaused(false);
    setCartStatus("");
    setCartError("");
    setStatus("");
    setProduct(null);
    setCode("");
  }
  async function start() {
    if (camera !== "off" || starting.current || photoLock.current || paused)
      return;
    prepareAudio();
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setStatus("scanSecure");
      return;
    }
    starting.current = true;
    const id = ++generation.current;
    const el = video.current;
    setCamera("starting");
    setStatus("");
    try {
      const reader = makeReader();
      const c = await reader.decodeFromConstraints(
        {
          audio: false,
          video: {
            ...(device
              ? { deviceId: { exact: device } }
              : { facingMode: { ideal: "environment" } }),
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
        },
        el,
        (result) => {
          if (
            result &&
            alive.current &&
            id === generation.current &&
            normalizeBarcode(result.getText())
          )
            void resolve(result.getText());
        },
      );
      if (!alive.current || id !== generation.current) {
        await c.stop();
        return;
      }
      controls.current = c;
      setTorchAvailable(typeof c.switchTorch === "function");
      setCamera("on");
      const track = el.srcObject?.getVideoTracks?.()[0];
      if (track) {
        const settings = track.getSettings();
        setResolution(
          settings.width && settings.height
            ? `${settings.width} × ${settings.height}`
            : "",
        );
        try {
          if (track.getCapabilities?.().focusMode?.includes("continuous"))
            await track.applyConstraints({
              ...track.getConstraints(),
              advanced: [{ focusMode: "continuous" }],
            });
        } catch {
          /* optional autofocus */
        }
      }
      try {
        const list = await navigator.mediaDevices.enumerateDevices();
        if (alive.current && id === generation.current)
          setDevices(list.filter((d) => d.kind === "videoinput" && d.deviceId));
      } catch {
        /* optional camera list */
      }
    } catch (e) {
      if (!alive.current || id !== generation.current) return;
      stop();
      setStatus(
        e.name === "NotAllowedError"
          ? "scanPermission"
          : e.name === "NotFoundError"
            ? "scanNoCamera"
            : "scanCameraError",
      );
    } finally {
      starting.current = false;
    }
  }
  async function scanPhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || photoLock.current || pending.current || paused) return;
    if (file.size > 20 * 1024 * 1024) {
      setStatus("qaPhotoLarge");
      return;
    }
    prepareAudio();
    stop();
    photoLock.current = true;
    setPhotoBusy(true);
    setStatus("qaPhotoReading");
    const id = generation.current;
    const url = URL.createObjectURL(file);
    try {
      const result = await makeReader().decodeFromImageUrl(url);
      if (alive.current && id === generation.current) {
        if (normalizeBarcode(result.getText())) await resolve(result.getText());
        else setStatus("scanInvalid");
      }
    } catch {
      if (alive.current && id === generation.current)
        setStatus("qaPhotoFailed");
    } finally {
      URL.revokeObjectURL(url);
      photoLock.current = false;
      if (alive.current) setPhotoBusy(false);
    }
  }
  async function flipTorch() {
    const c = controls.current;
    if (!c?.switchTorch) return;
    try {
      await c.switchTorch(!torch);
      if (controls.current === c) setTorch(!torch);
    } catch {
      setStatus("scanTorchError");
    }
  }
  const format = new Intl.NumberFormat(
    i18n.language === "hi-Latn" ? "en-IN" : i18n.language,
    { style: "currency", currency: store?.currency || "INR" },
  );
  return (
    <section className={"bf-scan-page " + (focus ? "bf-scan-focus" : "")}>
      <header className="bf-scan-heading">
        <div>
          <h1>
            {t(
              addMode ? "qaScanAdd" : billingMode ? "posScan" : "scannerTitle",
            )}
          </h1>
          <p>
            {t(
              addMode
                ? "qaScanIntro"
                : billingMode
                  ? "posScanIntro"
                  : "scanIntro",
            )}
          </p>
        </div>
        <span className="bf-scan-tag">
          <ScanBarcode size={16} />
          {t(billingMode ? "billing" : "scanLookupMode")}
        </span>
      </header>
      <div className="bf-pos-scan-actions">
        <button
          type="button"
          className="bf-scan-outline"
          aria-pressed={focus}
          onClick={() => setFocus((v) => !v)}
        >
          {focus ? <Minimize2 size={17} /> : <Maximize2 size={17} />}{" "}
          {t(focus ? "pwaExitFocus" : "pwaFocus")}
        </button>
        <Link className="bf-scan-outline" to="/pos">
          {t("posCart")}
        </Link>
        {!billingMode && !addMode && (
          <Link
            className="bf-scan-primary"
            to="/scanner?mode=billing"
            reloadDocument
          >
            {t("posScan")}
          </Link>
        )}
        {billingMode && (
          <Link className="bf-scan-outline" to="/scanner" reloadDocument>
            {t("scanLookupMode")}
          </Link>
        )}
      </div>
      <div className="bf-scan-grid">
        <article className="bf-scan-panel">
          <div className="bf-scan-panel-head">
            <h2>
              <Camera size={20} />
              {t("scanCamera")}
            </h2>
            <button
              type="button"
              className="bf-scan-outline"
              aria-label={t("scanSound")}
              aria-pressed={sound}
              onClick={() => {
                soundRef.current = !sound;
                setSound(!sound);
                if (!sound) prepareAudio();
              }}
            >
              {sound ? <Volume2 size={19} /> : <VolumeX size={19} />}
            </button>
          </div>
          <label className="bf-field">
            {t("qaCameraDevice")}
            <select
              value={device}
              disabled={camera !== "off" || photoBusy}
              onChange={(e) => setDevice(e.target.value)}
            >
              <option value="">{t("qaAutoCamera")}</option>
              {devices.map((d, i) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || `${t("scanCamera")} ${i + 1}`}
                </option>
              ))}
            </select>
          </label>
          <div className="bf-scan-view">
            <video
              ref={video}
              muted
              playsInline
              autoPlay
              aria-label={t("scanCamera")}
            />
            {camera === "on" ? (
              <div
                className={"bf-scan-target " + (paused ? "paused" : "")}
                aria-hidden="true"
              />
            ) : (
              <div className="bf-scan-placeholder">
                <ScanBarcode size={52} />
                <span>
                  {t(camera === "starting" ? "processing" : "scanStartHint")}
                </span>
              </div>
            )}
          </div>
          <div className="bf-scan-actions">
            {camera === "off" ? (
              <button
                className="bf-scan-primary"
                disabled={paused || photoBusy}
                onClick={start}
              >
                <Camera size={19} />
                {t("scanStart")}
              </button>
            ) : (
              <button className="bf-scan-outline" onClick={stop}>
                <Square size={17} />
                {t("scanStop")}
              </button>
            )}
            <button
              className="bf-scan-outline"
              disabled={!torchAvailable}
              aria-pressed={torch}
              onClick={flipTorch}
            >
              <Flashlight size={18} />
              {t("scanTorch")}
            </button>
            {paused && (
              <button
                className="bf-scan-primary"
                disabled={busy}
                onClick={next}
              >
                <RefreshCw size={17} />
                {t("scanNext")}
              </button>
            )}
          </div>
          <p className="bf-scan-note">
            {t("qaFocusTip")} {resolution && ` (${resolution})`}
          </p>
          <label className="bf-scan-outline bf-scan-photo">
            {t("qaPhoto")}
            <input
              type="file"
              accept="image/*"
              disabled={busy || paused || photoBusy || camera === "starting"}
              onChange={scanPhoto}
            />
          </label>
          <form
            className="bf-scan-manual"
            onSubmit={(e) => {
              e.preventDefault();
              prepareAudio();
              void resolve(code);
            }}
          >
            <label htmlFor="scan-code">{t("scanManual")}</label>
            <div>
              <input
                id="scan-code"
                className="bf-input"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                maxLength={64}
                disabled={busy || paused || photoBusy}
                placeholder="890…"
                autoComplete="off"
              />
              <button
                className="bf-scan-primary"
                disabled={busy || paused || photoBusy || !code.trim()}
              >
                {t("scanFind")}
              </button>
            </div>
          </form>
          <p className="bf-scan-note">
            {t(billingMode ? "posScanPrivacy" : "scanPrivacy")}
          </p>
        </article>
        <article className="bf-scan-panel">
          <h2>
            <Package size={20} />
            {t("scanResult")}
          </h2>
          {status && (
            <p
              role="status"
              className={
                "bf-scan-status " + (status === "scanFound" ? "found" : "")
              }
            >
              {status === "scanFound" && <CheckCircle2 size={18} />} {t(status)}
            </p>
          )}
          {product ? (
            <div className="bf-scan-result">
              <h3>{product.name}</h3>
              <p>{product.category || "—"}</p>
              <strong>{format.format(product.sellingPricePaise / 100)}</strong>
              <dl>
                <dt>{t("barcode")}</dt>
                <dd>{product.barcode}</dd>
                <dt>{t("sku")}</dt>
                <dd>{product.sku}</dd>
                <dt>{t("stock")}</dt>
                <dd>
                  {product.stockMilli / 1000} {product.unit}
                </dd>
                <dt>{t("taxRate")}</dt>
                <dd>{product.taxRateBp / 100}%</dd>
              </dl>
              {product.stockMilli === 0 && (
                <p className="bf-scan-note">{t("outOfStock")}</p>
              )}
            </div>
          ) : (
            <div className="bf-scan-empty">
              <ScanBarcode size={34} />
              <p>{t("scanEmpty")}</p>
            </div>
          )}
          {cartStatus && (
            <p role="status" className="bf-scan-status found">
              {t(cartStatus)}
            </p>
          )}
          {cartError && (
            <p role="alert" className="bf-error">
              {t(cartError)}
            </p>
          )}
          {paused && code && (
            <p className="bf-scan-note">
              {t("qaDetected")}: <code>{code}</code>
            </p>
          )}
          {status === "scanMissing" && (
            <Link
              to="/products"
              state={{ newBarcode: code }}
              className="bf-scan-primary"
            >
              {t("qaAddDetected")}
            </Link>
          )}
          {product && (
            <Link
              to="/products"
              state={{ findBarcode: product.barcode }}
              className="bf-scan-outline"
            >
              {t("qaExisting")}
            </Link>
          )}
          <div className="bf-scan-history">
            <h2>{t("scanHistory")}</h2>
            {history.length === 0 ? (
              <p className="bf-scan-note">{t("scanNoHistory")}</p>
            ) : (
              history.map((h, i) => (
                <div key={h.time + "-" + i}>
                  <span>
                    <b>{h.name}</b>
                    <small>{h.code}</small>
                  </span>
                  <small>
                    {new Date(h.time).toLocaleTimeString(
                      i18n.language === "hi-Latn" ? "en-IN" : i18n.language,
                      { hour: "2-digit", minute: "2-digit" },
                    )}
                  </small>
                </div>
              ))
            )}
          </div>
        </article>
      </div>
    </section>
  );
}
