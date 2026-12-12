import { normalizeBarcode } from "./scanner.mjs";

export function validGTIN(code) {
  if (typeof code !== "string" || !/^\d{12,13}$/.test(code)) return false;
  const digits = code.slice(0, -1).split("").reverse();
  const sum = digits.reduce(
    (s, d, i) => s + Number(d) * (i % 2 === 0 ? 3 : 1),
    0,
  );
  return (10 - (sum % 10)) % 10 === Number(code.at(-1));
}
// A UPC-A may be decoded as its EAN-13 equivalent with one leading zero.
// Exact matches always take precedence. Never strip arbitrary leading zeros.
export function lookupCandidates(raw) {
  const code = normalizeBarcode(raw);
  if (!code) return [];
  if (!validGTIN(code)) return [code];
  if (code.length === 12) return [code, "0" + code];
  if (code.length === 13 && code.startsWith("0")) return [code, code.slice(1)];
  return [code];
}
