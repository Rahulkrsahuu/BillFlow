import { useEffect, useRef, useState } from "react";
import JsBarcode from "jsbarcode";
import { useTranslation } from "react-i18next";
export function downloadFile(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export default function BarcodeLabel({ product }) {
  const { t } = useTranslation();
  const ref = useRef(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    try {
      JsBarcode(ref.current, product.barcode, {
        format: "CODE128",
        width: 2,
        height: 64,
        margin: 12,
        displayValue: true,
        fontSize: 13,
      });
      setError(false);
    } catch {
      setError(true);
    }
  }, [product.barcode]);
  return (
    <div className="bf-label-area">
      <div className="bf-barcode-paper">
        <strong>{product.name}</strong>
        <svg ref={ref} role="img" aria-label={product.barcode} />
      </div>
      {error ? (
        <p className="bf-error">{t("invalidProduct")}</p>
      ) : (
        <div className="bf-product-actions">
          <button
            className="bf-outline"
            onClick={() =>
              downloadFile(
                new Blob([new XMLSerializer().serializeToString(ref.current)], {
                  type: "image/svg+xml",
                }),
                `${product.sku}-barcode.svg`,
              )
            }
          >
            {t("downloadLabel")}
          </button>
          <button className="bf-action" onClick={() => window.print()}>
            {t("printLabel")}
          </button>
        </div>
      )}
    </div>
  );
}
