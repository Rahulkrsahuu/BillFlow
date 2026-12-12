export function quantityMilli(value) {
  const s = String(value).trim();
  if (!/^\d+(?:\.\d{1,3})?$/.test(s)) throw new Error("Invalid quantity");
  const [a, b = ""] = s.split(".");
  const n = Number(a) * 1000 + Number(b.padEnd(3, "0"));
  if (!Number.isSafeInteger(n) || n <= 0 || n > 1e12)
    throw new Error("Invalid quantity");
  return n;
}
export function newer(old, next) {
  return !old || next.id !== old.id || next.revision >= old.revision
    ? next
    : old;
}
