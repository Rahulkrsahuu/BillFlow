import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import api from "../services/api";
import { money } from "../utils/invoice.mjs";
export default function CustomerPicker({ selected, onSelect, disabled }) {
  const { t, i18n } = useTranslation();
  const [q, setQ] = useState(""),
    [rows, setRows] = useState(null),
    [busy, setBusy] = useState(false),
    [err, setErr] = useState(false);
  async function search() {
    setBusy(true);
    setErr(false);
    try {
      const { data } = await api.get("/billing/customers", { params: { q } });
      setRows(data.customers);
    } catch {
      setErr(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="bf-credit-box">
      {selected ? (
        <div>
          <strong>{selected.name}</strong>
          <p>
            {selected.phone} · {t("custBalance")}:{" "}
            {money(selected.balancePaise, i18n.language)}
          </p>
          <button
            type="button"
            className="bf-outline"
            disabled={disabled}
            onClick={() => {
              onSelect(null);
              setRows(null);
            }}
          >
            {t("custUnlink")}
          </button>
        </div>
      ) : (
        <>
          <label className="bf-label">
            {t("custSelect")}
            <input
              className="bf-input"
              value={q}
              disabled={disabled || busy}
              maxLength={100}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
          <button
            type="button"
            className="bf-outline"
            onClick={search}
            disabled={disabled || busy}
          >
            {t("custSearch")}
          </button>
          {err && <p className="bf-error">{t("custError")}</p>}
          {rows?.map((c) => (
            <button
              key={c.id}
              type="button"
              className="bf-outline"
              disabled={disabled}
              onClick={() => {
                onSelect(c);
                setRows(null);
              }}
            >
              {c.name} · {c.phone}
            </button>
          ))}
          {rows?.length === 0 && <p>{t("custEmpty")}</p>}
          <Link className="bf-link" to="/customers">
            {t("custManage")}
          </Link>
        </>
      )}
    </div>
  );
}
