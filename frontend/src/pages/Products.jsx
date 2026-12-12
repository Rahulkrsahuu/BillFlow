import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Plus,
  Search,
  Package,
  TriangleAlert,
  Archive,
  RefreshCw,
  Barcode,
  Upload,
  Boxes,
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  ScanBarcode,
} from "lucide-react";
import Papa from "papaparse";
import api from "../services/api";
import { useAuth } from "../providers/AuthProvider";
import BarcodeLabel, { downloadFile } from "../components/BarcodeLabel";
import "../products.css";
import "../i18n/quickAddTranslations";
import { normalizeBarcode } from "../utils/scanner.mjs";
const units = ["pcs", "kg", "g", "l", "ml", "m", "box", "pack"];
const blank = (rate) => ({
  name: "",
  category: "",
  sku: "",
  barcode: "",
  unit: "pcs",
  purchasePrice: "0",
  sellingPrice: "",
  mrp: "",
  taxRate: String(rate ?? 0),
  hsn: "",
  stock: "0",
  lowStock: "0",
  batch: "",
  expiry: "",
  image: "",
});
const formFor = (p) => ({
  ...blank(),
  name: p.name,
  category: p.category || "",
  sku: p.sku,
  barcode: p.barcode,
  unit: p.unit,
  purchasePrice: String(p.purchasePricePaise / 100),
  sellingPrice: String(p.sellingPricePaise / 100),
  mrp: p.mrpPaise == null ? "" : String(p.mrpPaise / 100),
  taxRate: String(p.taxRateBp / 100),
  hsn: p.hsn || "",
  stock: String(p.stockMilli / 1000),
  lowStock: String(p.lowStockMilli / 1000),
  batch: p.batch || "",
  expiry: p.expiry || "",
  image: p.image || "",
  version: p.updatedAt,
});
const csvHeaders = [
  "name",
  "category",
  "sku",
  "barcode",
  "unit",
  "purchasePrice",
  "sellingPrice",
  "mrp",
  "taxRate",
  "hsn",
  "stock",
  "lowStock",
  "batch",
  "expiry",
];
function Modal({ title, close, busy, children }) {
  const ref = useRef(null);
  const closeRef = useRef(close);
  const busyRef = useRef(busy);
  closeRef.current = close;
  busyRef.current = busy;
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="bf-product-modal"
      onCancel={(e) => {
        e.preventDefault();
        if (!busyRef.current) closeRef.current();
      }}
    >
      <header>
        <h2>{title}</h2>
        <button
          type="button"
          className="bf-outline"
          disabled={busy}
          onClick={close}
          aria-label="Close"
        >
          ×
        </button>
      </header>
      {children}
    </dialog>
  );
}
export default function Products() {
  const { t, i18n } = useTranslation();
  const { store } = useAuth();
  const location = useLocation(),
    navigate = useNavigate();
  const [advanced, setAdvanced] = useState(false),
    [detailError, setDetailError] = useState("");
  const [query, setQuery] = useState(""),
    [status, setStatus] = useState("active"),
    [page, setPage] = useState(1),
    [data, setData] = useState({
      products: [],
      total: 0,
      limit: 20,
      stats: { active: 0, low: 0, out: 0 },
    }),
    [refresh, setRefresh] = useState(0),
    [loading, setLoading] = useState(true),
    [listError, setListError] = useState(false),
    [modal, setModal] = useState(null),
    [form, setForm] = useState(blank(0)),
    [selected, setSelected] = useState(null),
    [editingExisting, setEditingExisting] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [adjust, setAdjust] = useState({
      direction: "in",
      quantity: "",
      reason: "",
    }),
    [csv, setCsv] = useState([]),
    [csvReport, setCsvReport] = useState(null),
    [notice, setNotice] = useState("");
  const operation = useRef(false);
  const money = (n) =>
    new Intl.NumberFormat(
      i18n.language === "hi-Latn" ? "en-IN" : i18n.language,
      { style: "currency", currency: "INR" },
    ).format(n / 100);
  const reload = () => setRefresh((n) => n + 1);
  const close = () => {
    if (!operation.current) {
      setModal(null);
      setError("");
      setDetailError("");
    }
  };
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setListError(false);
    const id = setTimeout(async () => {
      try {
        const res = await api.get("/products", {
          params: { q: query, status, page },
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setData(res.data);
          if (page > 1 && (page - 1) * res.data.limit >= res.data.total)
            setPage(Math.max(1, Math.ceil(res.data.total / res.data.limit)));
        }
      } catch (e) {
        if (!controller.signal.aborted) setListError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 180);
    return () => {
      clearTimeout(id);
      controller.abort();
    };
  }, [query, status, page, refresh, store._id]);
  const run = async (fn, stock = false) => {
    if (operation.current) return;
    operation.current = true;
    setBusy(true);
    setError("");
    setDetailError("");
    try {
      await fn();
    } catch (e) {
      const msg = e.response?.data?.message;
      if ([400, 409].includes(e.response?.status) && typeof msg === "string")
        setDetailError(msg.slice(0, 300));
      setAdvanced(true);
      setError(
        e.response?.status === 409
          ? stock
            ? "stockConflict"
            : "catalogConflict"
          : e.response?.status === 400
            ? "invalidProduct"
            : "authError",
      );
    } finally {
      operation.current = false;
      setBusy(false);
    }
  };
  const openNew = (barcode = "") => {
    setEditingExisting(false);
    setSelected(null);
    setAdvanced(false);
    setForm({
      ...blank(
        store.taxSettings?.registrationType === "regular"
          ? store.taxSettings?.defaultRate
          : 0,
      ),
      barcode: normalizeBarcode(barcode) || "",
    });
    setError("");
    setDetailError("");
    setModal("edit");
  };
  useEffect(() => {
    const code = normalizeBarcode(location.state?.newBarcode);
    const find = normalizeBarcode(location.state?.findBarcode);
    if (code) {
      openNew(code);
      navigate(location.pathname, { replace: true, state: null });
    } else if (find) {
      setQuery(find);
      setStatus("active");
      setPage(1);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.key]);
  const open = async (p, kind) => {
    setAdvanced(true);
    setDetailError("");
    setEditingExisting(kind === "edit");
    setSelected(null);
    setModal(kind);
    setError("");
    setAdjust({ direction: "in", quantity: "", reason: "" });
    await run(async () => {
      const { data } = await api.get(`/products/${p._id}`);
      setSelected(data.product);
      if (kind === "edit") setForm(formFor(data.product));
    });
  };
  const save = (e) => {
    e.preventDefault();
    const scanNext =
      !selected && e.nativeEvent.submitter?.value === "scan-next";
    run(async () => {
      const payload = {
        ...form,
        purchasePrice: form.purchasePrice === "" ? "0" : form.purchasePrice,
        stock: form.stock === "" ? "0" : form.stock,
        lowStock: form.lowStock === "" ? "0" : form.lowStock,
      };
      if (selected) await api.patch(`/products/${selected._id}`, payload);
      else await api.post("/products", payload);
      setModal(null);
      setNotice("saved");
      reload();
      if (scanNext) navigate("/scanner?mode=add");
    });
  };
  const change = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const field = (key, label, opts = {}) => (
    <label className="bf-field" key={key}>
      {t(label)}
      <input
        value={form[key] ?? ""}
        onChange={(e) => change(key, e.target.value)}
        {...opts}
      />
    </label>
  );
  const handleImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 100000
    ) {
      setError("invalidLogo");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => change("image", String(reader.result));
    reader.onerror = () => setError("invalidLogo");
    reader.readAsDataURL(file);
  };
  const updateStock = (e) => {
    e.preventDefault();
    run(async () => {
      await api.post(`/products/${selected._id}/stock`, adjust);
      setModal(null);
      setNotice("saved");
      reload();
    }, true);
  };
  const setActive = (p) => {
    if (p.isActive && !window.confirm(t("archiveConfirm"))) return;
    setModal("status");
    setSelected(p);
    run(async () => {
      await api.patch(`/products/${p._id}/status`, { isActive: !p.isActive });
      setModal(null);
      reload();
    });
  };
  const importOpen = () => {
    setCsv([]);
    setCsvReport(null);
    setError("");
    setModal("import");
  };
  const readCsv = async (e) => {
    setError("");
    setCsvReport(null);
    setCsv([]);
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 200000) {
      setError("invalidCsv");
      return;
    }
    try {
      const parsed = Papa.parse(await file.text(), {
        header: true,
        skipEmptyLines: "greedy",
        transformHeader: (h) => h.trim().replace(/^\uFEFF/, ""),
      });
      if (
        parsed.errors.length ||
        !parsed.data.length ||
        parsed.data.length > 100 ||
        !["name", "unit", "sellingPrice"].every((k) =>
          parsed.meta.fields.includes(k),
        )
      ) {
        setError("invalidCsv");
        return;
      }
      setCsv(
        parsed.data.map((row) =>
          Object.fromEntries(
            csvHeaders
              .filter((k) => row[k] !== undefined)
              .map((k) => [k, row[k].trim()]),
          ),
        ),
      );
    } catch {
      setError("invalidCsv");
    }
  };
  const startImport = () =>
    run(async () => {
      const failures = [];
      let ok = 0;
      for (let i = 0; i < csv.length; i++) {
        try {
          const row = Object.fromEntries(
            Object.entries(csv[i]).filter(([, v]) => v !== ""),
          );
          await api.post("/products", {
            ...blank(store.taxSettings?.defaultRate),
            ...row,
          });
          ok++;
        } catch (e) {
          failures.push({ row: i + 2, status: e.response?.status || 0 });
        }
      }
      setCsvReport({ ok, total: csv.length, failures });
      setCsv([]);
      reload();
    });
  const title =
    modal === "edit"
      ? t(editingExisting ? "editProduct" : "addProduct")
      : modal === "stock"
        ? t("adjustStock")
        : modal === "history"
          ? t("stockHistory")
          : modal === "label"
            ? t("label")
            : modal === "status"
              ? t("archive")
              : t("importCsv");
  return (
    <>
      <div className="bf-heading bf-product-heading">
        <div>
          <p className="bf-muted">
            {store.name} / {t("inventory")}
          </p>
          <h1>{t("products")}</h1>
          <p className="bf-muted">{t("catalogIntro")}</p>
        </div>
        <div className="bf-product-actions">
          <button className="bf-outline" onClick={importOpen}>
            <Upload size={17} />
            {t("importCsv")}
          </button>
          <Link className="bf-action" to="/scanner?mode=add">
            <ScanBarcode size={18} />
            {t("qaScanAdd")}
          </Link>
          <button className="bf-outline" onClick={() => openNew()}>
            <Plus size={18} />
            {t("addProduct")}
          </button>
        </div>
      </div>
      <div className="bf-stat-grid">
        {[
          ["active", data.stats.active, Package],
          ["lowStock", data.stats.low, TriangleAlert],
          ["outOfStock", data.stats.out, Boxes],
        ].map(([key, val, Icon]) => (
          <article key={key} className="bf-panel bf-stat">
            <Icon size={24} />
            <h3>{t(key)}</h3>
            <strong>{val}</strong>
          </article>
        ))}
      </div>
      {notice && (
        <p className="bf-success" role="status">
          {t(notice)} <button onClick={() => setNotice("")}>×</button>
        </p>
      )}
      <section className="bf-panel bf-catalog">
        <div className="bf-catalog-tools">
          <label className="bf-search">
            <Search size={18} />
            <input
              aria-label={t("searchProducts")}
              placeholder={t("searchProducts")}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <select
            aria-label={t("stock")}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            {[
              ["active", "active"],
              ["low", "lowStock"],
              ["out", "outOfStock"],
              ["expiring", "expiring"],
              ["archived", "archived"],
            ].map(([v, k]) => (
              <option key={v} value={v}>
                {t(k)}
              </option>
            ))}
          </select>
          <button className="bf-outline" onClick={reload}>
            <RefreshCw size={16} />
            {t("refresh")}
          </button>
        </div>
        {listError ? (
          <p className="bf-error" role="alert">
            {t("authError")}
          </p>
        ) : loading ? (
          <p role="status" className="bf-muted">
            {t("processing")}
          </p>
        ) : !data.products.length ? (
          <div className="bf-catalog-empty">
            <Package size={38} />
            <p>{t("noProducts")}</p>
          </div>
        ) : (
          <div className="bf-product-table-wrap">
            <table className="bf-product-table">
              <thead>
                <tr>
                  {[
                    "productName",
                    "barcode",
                    "sellingPrice",
                    "stock",
                    "taxRate",
                    "settings",
                  ].map((k) => (
                    <th key={k}>{t(k)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.products.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <strong>{p.name}</strong>
                      <small>
                        {p.category || "—"} · {p.sku}
                      </small>
                    </td>
                    <td>
                      <code>{p.barcode}</code>
                    </td>
                    <td>{money(p.sellingPricePaise)}</td>
                    <td>
                      <span
                        className={
                          "bf-stock-pill " +
                          (p.stockMilli === 0
                            ? "empty"
                            : p.stockMilli <= p.lowStockMilli
                              ? "low"
                              : "")
                        }
                      >
                        {p.stockMilli / 1000} {p.unit}
                      </span>
                    </td>
                    <td>{p.taxRateBp / 100}%</td>
                    <td>
                      <div className="bf-row-actions">
                        {p.isActive && (
                          <>
                            <button onClick={() => open(p, "edit")}>
                              {t("editProduct")}
                            </button>
                            <button onClick={() => open(p, "stock")}>
                              <ArrowDownUp size={14} />
                              {t("stock")}
                            </button>
                          </>
                        )}
                        <button onClick={() => open(p, "history")}>
                          {t("stockHistory")}
                        </button>
                        <button onClick={() => open(p, "label")}>
                          <Barcode size={16} />
                          {t("label")}
                        </button>
                        <button onClick={() => setActive(p)}>
                          {t(p.isActive ? "archive" : "restore")}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="bf-pagination">
          <span>{t("itemsCount", { count: data.total })}</span>
          <div>
            <button
              className="bf-outline"
              disabled={page === 1 || loading}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft size={16} />
              {t("previous")}
            </button>
            <span>
              {t("pageOf", {
                page,
                total: Math.max(1, Math.ceil(data.total / data.limit)),
              })}
            </span>
            <button
              className="bf-outline"
              disabled={page * data.limit >= data.total || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              {t("nextPage")}
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </section>
      {modal && (
        <Modal title={title} close={close} busy={busy}>
          {error && (
            <p role="alert" className="bf-error">
              {t(error)}
              {detailError && (
                <>
                  <br />
                  {detailError}
                </>
              )}
            </p>
          )}
          {busy && (
            <p role="status" className="bf-muted">
              {t("processing")}
            </p>
          )}
          {modal === "edit" && (!editingExisting || selected) && (
            <form
              onSubmit={save}
              onInvalid={() => setAdvanced(true)}
              className="bf-product-form"
            >
              <fieldset disabled={busy} className="bf-fieldset">
                <p className="bf-info">{t("qaQuickHint")}</p>
                {field("barcode", "barcode", {
                  maxLength: 64,
                  required: !!selected,
                })}
                {!selected && form.barcode && (
                  <p className="bf-muted">
                    {t("qaDetected")}: {form.barcode}
                  </p>
                )}
                {!selected && !form.barcode && (
                  <p className="bf-muted">{t("autoCode")}</p>
                )}
                {field("name", "productName", {
                  required: true,
                  maxLength: 120,
                })}
                <div className="bf-fields">
                  {field("sellingPrice", "sellingPrice", {
                    type: "number",
                    min: 0,
                    step: "0.01",
                    required: true,
                  })}
                  {field("purchasePrice", "purchasePrice", {
                    type: "number",
                    min: 0,
                    step: "0.01",
                  })}
                  <label className="bf-field">
                    {t("unit")}
                    <select
                      value={form.unit}
                      disabled={!!selected}
                      onChange={(e) => change("unit", e.target.value)}
                    >
                      {units.map((u) => (
                        <option key={u}>{u}</option>
                      ))}
                    </select>
                  </label>
                  {!selected &&
                    field("stock", "openingStock", {
                      type: "number",
                      min: 0,
                      step: ["pcs", "box", "pack"].includes(form.unit)
                        ? 1
                        : "0.001",
                    })}
                  {field("taxRate", "taxRate", {
                    type: "number",
                    min: 0,
                    max: 100,
                    step: "0.01",
                    required: true,
                  })}
                </div>
                <p className="bf-muted">{t("qaCostTaxHint")}</p>
                <button
                  type="button"
                  className="bf-outline"
                  aria-expanded={advanced}
                  onClick={() => setAdvanced((x) => !x)}
                >
                  {t("qaAdvanced")} {advanced ? "−" : "+"}
                </button>
                <div hidden={!advanced} className="bf-quick-advanced">
                  <div className="bf-fields">
                    {field("category", "category", { maxLength: 80 })}
                    {field("sku", "sku", {
                      maxLength: 64,
                      required: !!selected,
                    })}
                    {field("mrp", "mrp", {
                      type: "number",
                      min: 0,
                      step: "0.01",
                    })}
                    {field("hsn", "hsn", { maxLength: 8 })}
                    {field("lowStock", "lowStockLimit", {
                      type: "number",
                      min: 0,
                      step: ["pcs", "box", "pack"].includes(form.unit)
                        ? 1
                        : "0.001",
                    })}
                    {field("batch", "batch", { maxLength: 80 })}
                    {field("expiry", "expiry", { type: "date" })}
                  </div>
                  <p className="bf-info">
                    {t("priceNote")} {t("singleBatch")}
                  </p>
                  <label className="bf-field">
                    {t("image")}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleImage}
                    />
                    <small>{t("imageHelp")} (100 KB)</small>
                  </label>
                  {form.image && (
                    <div className="bf-product-image">
                      <img src={form.image} alt="" />
                      <button
                        type="button"
                        className="bf-outline"
                        onClick={() => change("image", "")}
                      >
                        {t("remove")}
                      </button>
                    </div>
                  )}
                </div>
                <div className="bf-product-actions">
                  <button type="submit" className="bf-action" disabled={busy}>
                    {t("save")}
                  </button>
                  {!selected && (
                    <button
                      type="submit"
                      value="scan-next"
                      className="bf-outline"
                      disabled={busy}
                    >
                      <ScanBarcode size={17} />
                      {t("qaSaveNext")}
                    </button>
                  )}
                </div>
              </fieldset>
            </form>
          )}
          {modal === "stock" && selected && (
            <form className="bf-product-form" onSubmit={updateStock}>
              <p>
                <b>{selected.name}</b> · {selected.stockMilli / 1000}{" "}
                {selected.unit}
              </p>
              <fieldset className="bf-fieldset" disabled={busy}>
                <label className="bf-field">
                  {t("adjustStock")}
                  <select
                    value={adjust.direction}
                    onChange={(e) =>
                      setAdjust((a) => ({ ...a, direction: e.target.value }))
                    }
                  >
                    <option value="in">{t("stockIn")}</option>
                    <option value="out">{t("stockOut")}</option>
                  </select>
                </label>
                <label className="bf-field">
                  {t("quantity")}
                  <input
                    type="number"
                    min={
                      ["pcs", "box", "pack"].includes(selected.unit)
                        ? 1
                        : "0.001"
                    }
                    step={
                      ["pcs", "box", "pack"].includes(selected.unit)
                        ? 1
                        : "0.001"
                    }
                    required
                    value={adjust.quantity}
                    onChange={(e) =>
                      setAdjust((a) => ({ ...a, quantity: e.target.value }))
                    }
                  />
                </label>
                <label className="bf-field">
                  {t("reason")}
                  <input
                    required
                    maxLength={160}
                    value={adjust.reason}
                    onChange={(e) =>
                      setAdjust((a) => ({ ...a, reason: e.target.value }))
                    }
                  />
                </label>
                <button className="bf-action" disabled={busy}>
                  {t("save")}
                </button>
              </fieldset>
            </form>
          )}
          {modal === "history" && selected && (
            <div>
              <p>
                <b>{selected.name}</b> · {selected.stockMilli / 1000}{" "}
                {selected.unit}
              </p>
              {!selected.movements?.length ? (
                <p className="bf-muted">{t("noHistory")}</p>
              ) : (
                <div className="bf-movements">
                  {[...selected.movements].reverse().map((m, i) => (
                    <div key={i}>
                      <span>
                        <b>{m.reason}</b>
                        <small>
                          {new Date(m.at).toLocaleString(
                            i18n.language === "hi-Latn"
                              ? "en-IN"
                              : i18n.language,
                          )}
                        </small>
                      </span>
                      <strong
                        className={m.deltaMilli < 0 ? "decrease" : "increase"}
                      >
                        {m.deltaMilli > 0 ? "+" : ""}
                        {m.deltaMilli / 1000} {selected.unit}
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {modal === "label" && selected && <BarcodeLabel product={selected} />}
          {modal === "import" && (
            <div className="bf-product-form">
              <p className="bf-info">{t("importHelp")}</p>
              <button
                type="button"
                className="bf-outline"
                disabled={busy}
                onClick={() =>
                  downloadFile(
                    new Blob(
                      [
                        Papa.unparse([
                          csvHeaders,
                          [
                            "Milk 500ml",
                            "Dairy",
                            "MILK-500",
                            "8900000000012",
                            "pcs",
                            "25",
                            "30",
                            "32",
                            "0",
                            "",
                            "10",
                            "2",
                            "",
                            "",
                          ],
                        ]),
                      ],
                      { type: "text/csv;charset=utf-8" },
                    ),
                    "billflow-products.csv",
                  )
                }
              >
                {t("downloadCsv")}
              </button>
              <label className="bf-field">
                CSV
                <input
                  type="file"
                  accept=".csv,text/csv"
                  disabled={busy}
                  onChange={readCsv}
                />
              </label>
              {csv.length > 0 && (
                <>
                  <p>{t("itemsCount", { count: csv.length })}</p>
                  <button
                    className="bf-action"
                    disabled={busy}
                    onClick={startImport}
                  >
                    {t("startImport")}
                  </button>
                </>
              )}
              {csvReport && (
                <>
                  <p className="bf-info">{t("importResult", csvReport)}</p>
                  {csvReport.failures.map((f) => (
                    <p key={f.row} className="bf-muted">
                      CSV #{f.row}:{" "}
                      {t(
                        f.status === 409
                          ? "catalogConflict"
                          : f.status === 400
                            ? "invalidProduct"
                            : "authError",
                      )}
                    </p>
                  ))}
                </>
              )}
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
